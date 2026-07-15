const http = require("http");
const fs = require("fs");
const path = require("path");
const pricingHandler = require("./api/pricing");

const PORT = process.env.PORT || 8080;
const ROOT = __dirname;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
  ".woff2": "font/woff2"
};

function adaptResponse(res) {
  res.status = function (code) {
    res.statusCode = code;
    return res;
  };
  res.json = function (data) {
    if (!res.getHeader("Content-Type")) {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
    }
    res.end(JSON.stringify(data));
  };
  return res;
}

function readBody(req) {
  return new Promise(function (resolve, reject) {
    var chunks = [];
    req.on("data", function (chunk) {
      chunks.push(chunk);
    });
    req.on("end", function () {
      resolve(Buffer.concat(chunks).toString());
    });
    req.on("error", reject);
  });
}

function resolveFilePath(urlPath) {
  var clean = decodeURIComponent(urlPath.split("?")[0]);
  if (clean === "/") {
    return path.join(ROOT, "index.html");
  }
  if (!path.extname(clean)) {
    var htmlCandidate = path.join(ROOT, clean + ".html");
    if (fs.existsSync(htmlCandidate)) {
      return htmlCandidate;
    }
  }
  return path.join(ROOT, clean);
}

function serveStatic(res, filePath) {
  fs.readFile(filePath, function (err, data) {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    var ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    res.end(data);
  });
}

var server = http.createServer(function (req, res) {
  var urlPath = (req.url || "/").split("?")[0];

  if (urlPath === "/api/pricing") {
    readBody(req)
      .then(function (body) {
        if (body) {
          req.body = body;
        }
        adaptResponse(res);
        return pricingHandler(req, res);
      })
      .catch(function () {
        res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ error: "Server error" }));
      });
    return;
  }

  var filePath = resolveFilePath(urlPath);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  serveStatic(res, filePath);
});

server.listen(PORT, function () {
  console.log("KD Rider dev server running at http://localhost:" + PORT);
  console.log("Admin panel: http://localhost:" + PORT + "/admin.html");
  console.log("Pricing API: http://localhost:" + PORT + "/api/pricing");
});
