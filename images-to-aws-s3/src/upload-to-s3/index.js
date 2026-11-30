/**
 * Copyright (C) 2021 Axis Communications AB, Lund, Sweden
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

"use strict";

const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const env = require("./env");
const response = require("./response");

const s3 = new S3Client();

const getHandler = async () => {
  return response.OK;
};

const postHandler = async (event) => {
  const contentType = event.headers?.["content-type"];
  if (!contentType || !contentType.startsWith("image/")) {
    console.warn(
      "Rejected upload: unsupported or missing Content-Type:",
      contentType || "<none>"
    );
    return response.UnsupportedMediaType;
  }

  if (!event.body) {
    console.warn("Rejected upload: empty request body");
    return response.BadRequest;
  }

  const encoding = event.isBase64Encoded ? "base64" : "binary";
  const body = Buffer.from(event.body, encoding);

  if (body.length === 0) {
    console.warn("Rejected upload: decoded image body has 0 bytes");
    return response.BadRequest;
  }

  await s3.send(
    new PutObjectCommand({
      Bucket: env.bucketName,
      Key: env.objectKey,
      Body: body,
      ContentType: contentType,
    })
  );

  return response.OK;
};

const handler = async (event) => {
  switch (event.requestContext.http.method) {
    case "GET":
      return getHandler();

    case "POST":
      return postHandler(event);

    default:
      return response.MethodNotAllowed;
  }
};

module.exports = {
  handler,
};
