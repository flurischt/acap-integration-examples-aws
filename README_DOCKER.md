# Docker Environment & Deployment Guide

## 1. Build and run the Docker container

Run from the root of this repository:

```sh
# 1. Build the image
docker build -t axis-s3-sam .

# 2. Launch an interactive shell
#    - Mounts your local ~/.aws credentials (optional; or run `aws configure` inside)
#    - Mounts this repository to /workspace so build artifacts and samconfig.toml persist
docker run -it --rm \
  -v "$HOME/.aws:/root/.aws" \
  -v "$(pwd):/workspace" \
  axis-s3-sam
```

## 2. Build and deploy to AWS

Run inside the container:

```sh
cd images-to-aws-s3
sam build
sam deploy --guided
```

Key prompts during `sam deploy --guided`:

- **Stack Name**: e.g. `images-to-aws-s3`
- **AWS Region**: e.g. `eu-central-1`
- **Parameter ObjectKey**: Press Enter to keep `latest.jpg` (every upload overwrites this single S3 key)
- **Allow SAM CLI IAM role creation**: `Y`
- **UploadToS3Function has no authentication. Is this okay?**: `y` (`GET /` is intentionally public so the Axis camera's **Test** button can verify reachability; `POST /` requires `accessToken`)
- **Save arguments to configuration file**: `Y` (subsequent deploys only need `sam build && sam deploy`)

## 3. Retrieve your endpoint URL and access token

Run inside the container (adjust `STACK_NAME` and `AWS_DEFAULT_REGION` to match step 2):

```sh
export STACK_NAME="images-to-aws-s3"
export AWS_DEFAULT_REGION="eu-central-1"

RECIPIENT_URL=$(aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --query "Stacks[0].Outputs[?OutputKey=='Recipient'].OutputValue" \
  --output text)

BUCKET_NAME=$(aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --query "Stacks[0].Outputs[?OutputKey=='BucketName'].OutputValue" \
  --output text)

SECRET_ARN=$(aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --query "Stacks[0].Outputs[?OutputKey=='AccessTokenSecretArn'].OutputValue" \
  --output text)

ACCESS_TOKEN=$(aws secretsmanager get-secret-value \
  --secret-id "$SECRET_ARN" \
  --query SecretString \
  --output text | node -e 'console.log(JSON.parse(require("fs").readFileSync(0, "utf8")).accessToken)')

echo "Recipient URL: $RECIPIENT_URL"
echo "S3 Bucket:     $BUCKET_NAME"
echo "CGI Parameter: accessToken=$ACCESS_TOKEN"
```

## 4. Smoke-test from the container

Verify the deployment before configuring the camera:

```sh
# 1. Test unauthenticated GET / (expects HTTP 200)
curl -i "$RECIPIENT_URL/"

# 2. Test authenticated POST / with a minimal JPEG payload (expects HTTP 200)
printf '\xff\xd8\xff\xd9' | curl -i -X POST \
  "${RECIPIENT_URL}/?accessToken=${ACCESS_TOKEN}" \
  -H "Content-Type: image/jpeg" \
  --data-binary @-

# 3. Confirm latest.jpg was written to S3
aws s3 ls "s3://${BUCKET_NAME}/"
```

## 5. Configure the Axis camera (every 15 minutes)

Open your Axis camera's web interface (Axis OS >= 9.80) and navigate to **System → Events** (or **Settings → System → Events** on older firmware):

1. **Recipients** tab → Create a new recipient:
    - **Name**: `AWS S3`
    - **Type**: `HTTPS`
    - **URL**: Paste the `Recipient URL` from step 3
    - Click **Test** (optional, verifies `GET /` returns `200 OK`), then click **Save**.
2. **Schedules** tab → Create a new schedule:
    - **Type**: `Pulse`
    - **Name**: `Every 15 minutes`
    - **Repeat every**: `15 Minutes`
    - Click **Save**.
3. **Rules** tab → Create a new rule:
    - **Name**: `Images to AWS S3`
    - **Condition**: `Pulse` → `Every 15 minutes`
    - **Action**: `Send images through HTTPS`
        - **Recipient**: `AWS S3`
        - **Maximum images**: `1`
        - **Custom CGI parameters**: Paste `accessToken=<your-token>` from step 3 (make sure there are no leading or trailing spaces)
    - Click **Save**.

Notes:

- **Overwritten key**: The Lambda always writes to `s3://<BucketName>/latest.jpg` (or your chosen `ObjectKey`), ignoring whatever filename pattern the camera sends in `Content-Disposition`.
- **Max image size**: Keep single JPEG snapshots under **~4.5 MB** (AWS Lambda's 6 MB synchronous request limit after base64 encoding).
- **Network**: Direct outbound HTTPS from the camera is required (HTTP proxies are not supported by this example).

## 6. Cleanup

CloudFormation will not delete a non-empty S3 bucket, so empty the bucket first if you want to tear down the stack:

```sh
aws s3 rm "s3://${BUCKET_NAME}" --recursive
sam delete --stack-name "$STACK_NAME" --region "$AWS_DEFAULT_REGION"
```
