Build and run (from the root of this repository):
```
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

Build project (inside the container):
```
cd images-to-aws-s3
sam build
sam deploy --guided
```
