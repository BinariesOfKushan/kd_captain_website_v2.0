const http = require("http");
const fs = require("fs");
const path = require("path");

// Load .env before API handler runs
try {
  const envPath = path.join(__dirname, ".env");
  if (fs.existsSync(envPath)) {
    fs.readFileSync(envPath, "utf8").split(/\r?\n/).forEach(function (line) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) {
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
      }
    });
  }
} catch (e) { /* ignore */ }

const pricingHandler = require("./api/pricing");
const contactHandler = require("./api/contact");
const settingsHandler = require("./api/settings");
const enquiriesHandler = require("./api/enquiries");
const bookingsHandler = require("./api/bookings");
const fleetHandler = require("./api/fleet");

function mountApiRoute(urlPath, handler, req, res) {
  readBody(req)
    .then(function (body) {
      if (body) req.body = body;
      adaptResponse(res);
      return handler(req, res);
    })
    .catch(function () {
      res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: "Server error" }));
    });
}

const PORT = process.env.PORT || 3000;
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

  if (urlPath === "/api/contact") {
    mountApiRoute(urlPath, contactHandler, req, res);
    return;
  }

  if (urlPath === "/api/settings") {
    mountApiRoute(urlPath, settingsHandler, req, res);
    return;
  }

  if (urlPath === "/api/enquiries") {
    mountApiRoute(urlPath, enquiriesHandler, req, res);
    return;
  }

  if (urlPath === "/api/bookings") {
    mountApiRoute(urlPath, bookingsHandler, req, res);
    return;
  }

  if (urlPath === "/api/fleet") {
    mountApiRoute(urlPath, fleetHandler, req, res);
    return;
  }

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
  console.log("KD Captain dev server running at http://localhost:" + PORT);
  console.log("Admin panel: http://localhost:" + PORT + "/admin.html");
  console.log("Pricing API: http://localhost:" + PORT + "/api/pricing");
  console.log("Settings API: http://localhost:" + PORT + "/api/settings");
  console.log("Enquiries API: http://localhost:" + PORT + "/api/enquiries");
  console.log("Contact API: http://localhost:" + PORT + "/api/contact");
  console.log("Bookings API: http://localhost:" + PORT + "/api/bookings");
  console.log("Fleet API: http://localhost:" + PORT + "/api/fleet");
});

server.on("error", function (err) {
  if (err.code === "EADDRINUSE") {
    console.error("Port " + PORT + " is already in use. Stop the other server (e.g. npx serve or an old node process) and run `npm start` again.");
    process.exit(1);
  }
  throw err;
});
