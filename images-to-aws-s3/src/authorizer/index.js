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

const crypto = require("crypto");
const secrets = require("./secrets");

const sha256 = (value) => crypto.createHash("sha256").update(value).digest();

const safeEqual = (expected, provided) => {
  if (
    typeof expected !== "string" ||
    expected.length === 0 ||
    typeof provided !== "string" ||
    provided.length === 0
  ) {
    return false;
  }

  return crypto.timingSafeEqual(sha256(expected), sha256(provided));
};

const handler = async (event) => {
  const accessToken = await secrets.getAccessToken();
  const providedToken = event.queryStringParameters?.accessToken;
  const isAuthorized = safeEqual(accessToken, providedToken);

  return {
    isAuthorized,
  };
};

module.exports = {
  handler,
};
