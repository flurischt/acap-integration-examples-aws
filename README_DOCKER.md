Build and run:
```
# 1. Build the image
docker build -t axis-s3-sam .

# 2. Launch an interactive shell
#    - Mounts your local ~/.aws credentials (optional; or run `aws configure` inside)
#    - Mounts the current directory to /workspace so cloned files and samconfig.toml persist
docker run -it --rm \
  -v "$HOME/.aws:/root/.aws" \
  -v "$(pwd):/workspace" \
  axis-s3-sam
```

Build project:
```
git clone https://github.com/AxisCommunications/acap-integration-examples-aws.git
cd acap-integration-examples-aws/images-to-aws-s3
sam build
sam deploy --guided
```
