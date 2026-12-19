// Runs once a day: if tonight is cold, email donors through SNS
import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";
const sns = new SNSClient({});

export const handler = async () => {
  const { TOPIC_ARN, LAT = "28.61", LON = "77.21", CITY = "Delhi", THRESHOLD = "10" } = process.env;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&daily=temperature_2m_min&timezone=Asia%2FKolkata&forecast_days=1`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Weather request failed");
  const min = (await res.json()).daily.temperature_2m_min[0];
  if (min > Number(THRESHOLD)) return { sent: false, min };

  await sns.send(new PublishCommand({
    TopicArn: TOPIC_ARN,
    Subject: `Cold night ahead in ${CITY}`,
    Message: `Tonight may drop to ${min}°C in ${CITY}. If you have a spare blanket or sweater, list it on WarmConnect.`,
  }));
  return { sent: true, min };
};
