const fs = require("fs");
const path = require("path");

const PRICING_PATH = path.join(process.cwd(), "pricing.json");
const DEFAULT_PRICING = { monthly: 6500, weekly: 2500, daily: 299, shortRide: 150 };

function readPricingFile() {
  try {
    return JSON.parse(fs.readFileSync(PRICING_PATH, "utf8"));
  } catch (e) {
    return DEFAULT_PRICING;
  }
}

function validatePricing(body) {
  return {
    monthly: Number(body.monthly),
    weekly: Number(body.weekly),
    daily: Number(body.daily),
    shortRide: Number(body.shortRide)
  };
}

async function updateGitHubPricing(pricing, token, repo) {
  const [owner, repoName] = repo.split("/");
  const filePath = "pricing.json";
  const headers = {
    Authorization: "Bearer " + token,
    Accept: "application/vnd.github+json",
    "Content-Type": "application/json",
    "X-GitHub-Api-Version": "2022-11-28"
  };

  let sha;
  const getRes = await fetch(
    "https://api.github.com/repos/" + owner + "/" + repoName + "/contents/" + filePath,
    { headers }
  );
  if (getRes.ok) {
    const file = await getRes.json();
    sha = file.sha;
  }

  const content = Buffer.from(JSON.stringify(pricing, null, 2) + "\n").toString("base64");
  const putRes = await fetch(
    "https://api.github.com/repos/" + owner + "/" + repoName + "/contents/" + filePath,
    {
      method: "PUT",
      headers,
      body: JSON.stringify({
        message: "Update pricing via KD Rider admin panel",
        content,
        sha
      })
    }
  );

  if (!putRes.ok) {
    const err = await putRes.text();
    throw new Error("GitHub update failed: " + err);
  }
  return putRes.json();
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Admin-Key");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method === "GET") {
    res.setHeader("Cache-Control", "public, max-age=60");
    return res.status(200).json(readPricingFile());
  }

  if (req.method === "POST") {
    const adminKey = req.headers["x-admin-key"];
    const expected = process.env.ADMIN_PASSWORD || "kdrider2026";

    if (!adminKey || adminKey !== expected) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    try {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      const pricing = validatePricing(body);
      const updatedAt = new Date().toISOString();
      const payload = Object.assign({}, pricing, { updatedAt });

      if (Object.values(pricing).some(function (v) { return !v || v < 0 || isNaN(v); })) {
        return res.status(400).json({ error: "Invalid pricing values" });
      }

      if (process.env.GITHUB_TOKEN) {
        await updateGitHubPricing(
          payload,
          process.env.GITHUB_TOKEN,
          process.env.GITHUB_REPO || "r-swetha1473/EV_RENTAL"
        );
        return res.status(200).json({ success: true, data: pricing, updatedAt: updatedAt, method: "github" });
      }

      try {
        fs.writeFileSync(PRICING_PATH, JSON.stringify(payload, null, 2) + "\n");
        return res.status(200).json({ success: true, data: pricing, updatedAt: updatedAt, method: "file" });
      } catch (writeErr) {
        return res.status(200).json({
          success: true,
          data: pricing,
          updatedAt: updatedAt,
          method: "manual",
          message: "Set GITHUB_TOKEN on Vercel for automatic updates, or download pricing.json and push to GitHub."
        });
      }
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
};
