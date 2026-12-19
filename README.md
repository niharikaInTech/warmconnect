# ❄️ WarmConnect

**Give what you don't need. Find what you do.**

WarmConnect is a free community platform that helps people pass winter essentials (blankets, sweaters, jackets) to neighbours who need them, and lets donors support verified NGOs directly.

Built for **Winter Hacks** (WeMakeDevs x AWS Builder Center, Bharat Builds Tour).

- Live demo: `ADD LINK`
- Demo video: `ADD YOUTUBE LINK`
- Team: `ADD NAMES`

## The problem

Every winter, many people go without warm clothes while others have spare blankets and jackets sitting unused. There is no simple, free way to connect them, and people who want to give money to an NGO can't easily tell which ones are genuine.

## What it does

- **Donate items:** list a new or pre-loved item with a photo, category, condition, area and a public pickup spot. Items are always free.
- **Discover:** search by item name and area, and filter by category, condition and new or pre-loved.
- **Reserve safely:** one person can reserve an item, and two people can't claim it at once. The reservation gets a private 6-digit handover code and is held for 48 hours.
- **Confirm handover:** the donor enters the receiver's code, which marks the item as given.
- **Verified NGOs:** NGOs register, and an admin checks their details before they appear publicly.
- **Donate money to NGOs:** the donate buttons open the donor's UPI app and pay the NGO directly. WarmConnect never holds or processes money.
- **Cold-wave alert (optional):** a scheduled function checks tomorrow's forecast and emails donors when it will be very cold.
- **Login (optional):** sign up, log in and log out with Amazon Cognito.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, React Router, plain CSS |
| API | AWS Lambda with a Function URL (Node.js) |
| Database | Amazon DynamoDB |
| Login | Amazon Cognito (optional) |
| Alerts | Amazon EventBridge Scheduler and Amazon SNS (optional) |
| Hosting | AWS Amplify Hosting |

```
React app  →  Lambda Function URL  →  DynamoDB
                    ↑
        EventBridge → cold-alert Lambda → SNS email
```

## Project structure

```
frontend/   React app (this repo's root if pushed separately)
backend/    index.mjs (API), coldalert.mjs (weather alert)
aws/        dynamodb.sh, iam-policy.json
GUIDE.md    step-by-step AWS setup
```

## Run it yourself

**1. Backend (AWS):** follow `GUIDE.md`. In short, create a DynamoDB table named `WarmConnectItems` with partition key `id` (String), create a Lambda from `backend/index.mjs`, add an `ADMIN_KEY` environment variable, and create a Function URL with CORS allowing the headers `content-type` and `x-admin-key`.

**2. Frontend (your computer):**

```bash
cd frontend
cp .env.example .env     # then put your Function URL in VITE_API_URL
npm install
npm run dev
```

Open `http://localhost:5173`.

**3. Deploy:** connect the GitHub repo to AWS Amplify and add `VITE_API_URL` as an environment variable.

## API

| Method and path | Purpose |
|---|---|
| `GET /items` | List available and reserved items |
| `POST /items` | Create an item |
| `POST /items/{id}/reserve` | Reserve an item and receive a handover code |
| `POST /items/{id}/give` | Confirm handover with the code |
| `GET /ngos` | List verified NGOs |
| `POST /ngos` | Apply as an NGO (starts as pending) |
| `GET /admin/ngos` | List all NGOs (needs `x-admin-key`) |
| `POST /admin/ngos/{id}/verify` or `reject` | Decide on an NGO (needs `x-admin-key`) |

## Design decisions

- **No double claims:** a DynamoDB conditional write allows a reservation only while an item is available or its hold has expired.
- **Privacy:** the public feed shows an area and a public pickup spot, never an address, and handover codes are never returned by the public API.
- **Trust for money:** only NGOs approved by an admin show donate buttons, and payments go straight from donor to NGO.
- **Photos:** resized in the browser to a small JPEG before upload.

## Known limitations

- The admin page uses a shared secret key, not full admin accounts.
- Login protects the Give page in the app only. The API does not check login tokens yet.
- No rate limiting on handover code attempts.
- Photos are stored in DynamoDB, which suits a demo. Amazon S3 would be the next step.
- The Lambda currently runs with a broad role. A least-privilege policy (`aws/iam-policy.json`) should replace it.

## Roadmap

Amazon S3 for photos, token checks on the API, NGO needs lists with progress, matching by area and urgency, a map of pickup areas, and Hindi and Telugu support.

## AI assistance

Parts of this project's code were written with AI assistance (Claude by Anthropic), then reviewed, tested and adapted by the team.

## Licence

MIT. Free to use and adapt.
