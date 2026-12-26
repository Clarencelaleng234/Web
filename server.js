// Tiny relay for syncing Backrooms between your devices.
// Run:  node server.js        (no packages needed, Node 14+)
const http = require("http");
const fs = require("fs");

const PORT = process.env.PORT || 3000;
const FILE = "rooms.json";

let rooms = {};
try {
	rooms = JSON.parse(fs.readFileSync(FILE, "utf8"));
} catch (e) {
	rooms = {};
}

function persist() {
	try {
		fs.writeFileSync(FILE, JSON.stringify(rooms));
	} catch (e) {}
}

const server = http.createServer((req, res) => {
	const url = new URL(req.url, "http://localhost");
	res.setHeader("Content-Type", "application/json");

	if (url.pathname !== "/state") {
		res.writeHead(404);
		return res.end("{}");
	}

	const room = (url.searchParams.get("room") || "default").slice(0, 100);

	if (req.method === "GET") {
		res.writeHead(200);
		return res.end(JSON.stringify(rooms[room] || { rev: 0 }));
	}

	if (req.method === "POST") {
		let body = "";
		req.on("data", (chunk) => {
			body += chunk;
			if (body.length > 10000) req.destroy();
		});
		req.on("end", () => {
			try {
				const d = JSON.parse(body);
				const x = Number(d.x), y = Number(d.y), z = Number(d.z);
				if (![x, y, z].every(Number.isFinite)) throw new Error("bad numbers");
				const prev = rooms[room] || { rev: 0 };
				rooms[room] = {
					x, y, z,
					rot: Number(d.rot) || 0,
					seed: Number(d.seed) || 0,
					rev: prev.rev + 1,
				};
				persist();
				res.writeHead(200);
				res.end(JSON.stringify(rooms[room]));
			} catch (e) {
				res.writeHead(400);
				res.end("{}");
			}
		});
		return;
	}

	res.writeHead(405);
	res.end("{}");
});

server.listen(PORT, "0.0.0.0", () => {
	console.log("Backrooms relay running on port " + PORT);
});
