# WarmConnect

TODO: one or two lines on what WarmConnect does and who it's for.

## Architecture

```
React (Vite) frontend  ──►  AWS Lambda (Function URL)  ──►  DynamoDB
        │
        └──►  Amazon Cognito (sign-up / login)
```

| Part | Tech |
|---|---|
| Frontend | React, Vite |
| Backend | Node.js on AWS Lambda (`.mjs`), Lambda Function URL |
| Database | Amazon DynamoDB |
| Authentication | Amazon Cognito user pool (SPA app client, no secret) |

## Repositories

- **Frontend:** `<link to frontend repo>`
- **Backend:** https://github.com/niharikaInTech/warmconnect

## Backend Structure

```
.
├── aws/
│   ├── dynamodb.sh        # Creates the DynamoDB table(s)
│   └── iam-policy.json    # IAM permissions for the Lambda
└── backend/
    ├── index.mjs          # Main Lambda handler (API)
    └── coldalert.mjs      # Cold alert handler (TODO: describe)
```

## Getting Started

### Prerequisites

- Node.js 18+
- An AWS account and the AWS CLI (`aws configure`)

### 1. Backend (AWS)

1. Create the table: `bash aws/dynamodb.sh`
2. Attach `aws/iam-policy.json` to the Lambda execution role.
3. Zip the `backend/` folder, upload it to a Lambda function, and set the handler to `index.handler`.
4. Enable a **Function URL** and allow your frontend origin in its CORS settings.
5. Set Lambda environment variables (TODO: list the ones your code reads, e.g. `TABLE_NAME`).

### 2. Authentication (Cognito)

1. Create a user pool and an app client of type **Single-page application** (no client secret).
2. Enable `ALLOW_USER_SRP_AUTH` (and `ALLOW_USER_PASSWORD_AUTH` if the app uses it).
3. Note the **User pool ID** and **Client ID**.

### 3. Frontend

```bash
npm install
cp .env.example .env     # on Windows: copy .env.example .env
npm run dev
```

Edit `.env`:

```
VITE_API_URL=https://your-lambda-function-url
VITE_COGNITO_POOL_ID=ap-south-1_xxxxxxxxx
VITE_COGNITO_CLIENT_ID=your-app-client-id
```

The app runs at http://localhost:5173. Restart the dev server after changing `.env`.

## Deployment

- **Frontend:** deploy to Vercel or Netlify and add the three `VITE_` variables in the project's Environment Variables settings. Add the deployed URL to Cognito's allowed callback URLs and to the Lambda's CORS settings.
- **Backend:** re-upload the zip to Lambda after code changes.

## Security Notes

- Never commit `.env`, access keys, or passwords.
- Keep `.env` in `.gitignore`; only `.env.example` (with placeholders) is committed.
- Use least-privilege IAM permissions, and restrict CORS to your own domain in production.

## License

TODO: add a license or remove this section.
