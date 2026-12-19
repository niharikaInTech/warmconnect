// WarmConnect API (AWS Lambda behind a Function URL)
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, ScanCommand, PutCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { randomUUID, randomInt } from "node:crypto";

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TableName = "WarmConnectItems";
const HOLD_MS = 48 * 60 * 60 * 1000;

const clean = (body, key, max) => {
  const v = String(body[key] || "").trim();
  return v && v.length <= max ? v : null;
};

const reply = (statusCode, body) => ({
  statusCode,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

export const handler = async (event) => {
  const method = event.requestContext.http.method;
  const path = event.rawPath;
  try {
    const body = event.body
      ? JSON.parse(event.isBase64Encoded ? Buffer.from(event.body, "base64") : event.body)
      : {};

    const isNgo = (i) => i.kind === "ngo";
    const isAdmin = () => process.env.ADMIN_KEY && event.headers["x-admin-key"] === process.env.ADMIN_KEY;

    // ---- NGOs: anyone can apply, only the admin can verify ----
    if (method === "GET" && path === "/ngos") {
      const { Items } = await db.send(new ScanCommand({ TableName }));
      return reply(200, Items.filter((i) => isNgo(i) && i.status === "verified")
        .map(({ id, name, city, about, upi }) => ({ id, name, city, about, upi })));
    }
    if (method === "POST" && path === "/ngos") {
      const ngo = { id: randomUUID(), kind: "ngo", status: "pending", createdAt: Date.now() };
      const limits = { name: 80, city: 60, about: 300, upi: 60, contact: 100, proof: 200 };
      for (const [key, max] of Object.entries(limits)) {
        const v = clean(body, key, max);
        if (!v) return reply(400, { error: `Check the ${key} field.` });
        ngo[key] = v;
      }
      if (!/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(ngo.upi)) return reply(400, { error: "That UPI ID looks wrong." });
      await db.send(new PutCommand({ TableName, Item: ngo }));
      return reply(201, { ok: true });
    }
    if (path.startsWith("/admin/")) {
      if (!isAdmin()) return reply(401, { error: "Wrong admin key." });
      if (method === "GET" && path === "/admin/ngos") {
        const { Items } = await db.send(new ScanCommand({ TableName }));
        return reply(200, Items.filter(isNgo).sort((a, b) => b.createdAt - a.createdAt));
      }
      const [, ngoId, verdict] = path.match(/^\/admin\/ngos\/([\w-]+)\/(verify|reject)$/) || [];
      if (method === "POST" && verdict) {
        await db.send(new UpdateCommand({
          TableName, Key: { id: ngoId },
          UpdateExpression: "SET #s = :v",
          ConditionExpression: "kind = :k",
          ExpressionAttributeNames: { "#s": "status" },
          ExpressionAttributeValues: { ":v": verdict === "verify" ? "verified" : "rejected", ":k": "ngo" },
        }));
        return reply(200, { ok: true });
      }
    }

    if (method === "GET" && path === "/items") {
      // A single scan is enough for a demo sized table
      const { Items } = await db.send(new ScanCommand({ TableName }));
      const now = Date.now();
      return reply(200, Items.filter((i) => !isNgo(i) && i.status !== "given")
        .sort((a, b) => b.createdAt - a.createdAt)
        .map(({ code, expiresAt, ...item }) => ({   // never send the code to the public
          ...item,
          status: item.status === "reserved" && expiresAt < now ? "available" : item.status,
        })));
    }

    if (method === "POST" && path === "/items") {
      const item = { id: randomUUID(), status: "available", createdAt: Date.now() };
      for (const key of ["title", "description", "category", "condition", "area", "pickup"]) {
        const value = String(body[key] || "").trim();
        if (!value || value.length > 100) return reply(400, { error: `Check the ${key} field.` });
        item[key] = value;
      }
      const photo = String(body.photo || "");
      if (photo && (!photo.startsWith("data:image/") || photo.length > 300000))
        return reply(400, { error: "Use a smaller photo." });
      item.photo = photo;
      await db.send(new PutCommand({ TableName, Item: item }));
      return reply(201, { id: item.id });
    }

    const [, id, action] = path.match(/^\/items\/([\w-]+)\/(reserve|give)$/) || [];
    if (method === "POST" && action === "reserve") {
      const code = String(randomInt(100000, 1000000));
      await db.send(new UpdateCommand({
        TableName, Key: { id },
        UpdateExpression: "SET #s = :r, code = :c, expiresAt = :e",
        // Only one person can win, even if two tap at the same moment
        ConditionExpression: "#s = :a OR (#s = :r AND expiresAt < :now)",
        ExpressionAttributeNames: { "#s": "status" },
        ExpressionAttributeValues: { ":r": "reserved", ":a": "available", ":c": code,
          ":e": Date.now() + HOLD_MS, ":now": Date.now() },
      }));
      return reply(200, { code });
    }

    if (method === "POST" && action === "give") {
      await db.send(new UpdateCommand({
        TableName, Key: { id },
        UpdateExpression: "SET #s = :g",
        ConditionExpression: "#s = :r AND code = :c AND expiresAt > :now",
        ExpressionAttributeNames: { "#s": "status" },
        ExpressionAttributeValues: { ":g": "given", ":r": "reserved",
          ":c": String(body.code), ":now": Date.now() },
      }));
      return reply(200, { ok: true });
    }

    return reply(404, { error: "Not found" });
  } catch (err) {
    if (err.name === "ConditionalCheckFailedException")
      return reply(409, { error: "That did not work: the item is already taken, or the code is wrong or expired." });
    console.error(err);
    return reply(500, { error: "Server error. Try again." });
  }
};
