const http = require('node:http');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs/promises');

const HOST = '127.0.0.1';
const PORT = Number(process.env.ORDERS_PORT || 3001);
const MAX_BODY_BYTES = 256 * 1024;
const ORDERS_FILE = path.join(__dirname, '..', 'data', 'orders.json');
const ALLOWED_ORIGINS = new Set([
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);

let writeQueue = Promise.resolve();

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function sendJson(response, statusCode, body) {
  response.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

function setCors(request, response) {
  const origin = request.headers.origin;
  if (!origin) return true;
  if (!ALLOWED_ORIGINS.has(origin)) return false;

  response.setHeader('Access-Control-Allow-Origin', origin);
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  response.setHeader('Vary', 'Origin');
  return true;
}

async function ensureOrdersFile() {
  await fs.mkdir(path.dirname(ORDERS_FILE), { recursive: true });
  try {
    await fs.writeFile(ORDERS_FILE, '[]\n', { flag: 'wx' });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
}

async function readOrders() {
  const contents = await fs.readFile(ORDERS_FILE, 'utf8');
  const orders = JSON.parse(contents);
  if (!Array.isArray(orders)) {
    throw new TypeError('The orders file must contain a JSON array.');
  }
  return orders;
}

async function readRequestBody(request) {
  const chunks = [];
  let size = 0;

  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      throw httpError(413, 'Order request is too large.');
    }
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw httpError(400, 'Request body must be valid JSON.');
  }
}

function createOrder(payload) {
  if (!payload || !Array.isArray(payload.items) || payload.items.length === 0) {
    throw httpError(400, 'An order must contain at least one item.');
  }

  const items = payload.items.map((item) => {
    if (!item || typeof item.productId !== 'string' || !item.productId.trim()) {
      throw httpError(400, 'Each order item must have a product ID.');
    }
    if (typeof item.title !== 'string' || !item.title.trim()) {
      throw httpError(400, 'Each order item must have a title.');
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      throw httpError(400, 'Each order item must have a positive integer quantity.');
    }
    if (!Number.isFinite(item.unitPrice) || item.unitPrice < 0) {
      throw httpError(400, 'Each order item must have a valid unit price.');
    }

    return {
      productId: item.productId.trim(),
      title: item.title.trim().slice(0, 200),
      image: typeof item.image === 'string' ? item.image.slice(0, 1000) : '',
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    };
  });

  const total = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  if (!Number.isFinite(total)) {
    throw httpError(400, 'Order total is invalid.');
  }

  return {
    orderId: randomUUID(),
    createdAt: new Date().toISOString(),
    items,
    total,
  };
}

function appendOrder(order) {
  const operation = writeQueue.then(async () => {
    const orders = await readOrders();
    orders.unshift(order);
    await fs.writeFile(ORDERS_FILE, `${JSON.stringify(orders, null, 2)}\n`, 'utf8');
    return order;
  });
  writeQueue = operation.then(() => undefined, () => undefined);
  return operation;
}

const server = http.createServer(async (request, response) => {
  if (!setCors(request, response)) {
    sendJson(response, 403, { error: 'Origin is not allowed.' });
    return;
  }

  if (request.method === 'OPTIONS') {
    response.writeHead(204);
    response.end();
    return;
  }

  const { pathname } = new URL(request.url, `http://${HOST}`);
  if (pathname !== '/api/orders') {
    sendJson(response, 404, { error: 'Endpoint not found.' });
    return;
  }

  try {
    if (request.method === 'GET') {
      sendJson(response, 200, { orders: await readOrders() });
      return;
    }

    if (request.method === 'POST') {
      const payload = await readRequestBody(request);
      const order = createOrder(payload);
      await appendOrder(order);
      sendJson(response, 201, { order });
      return;
    }

    response.setHeader('Allow', 'GET, POST, OPTIONS');
    sendJson(response, 405, { error: 'Method not allowed.' });
  } catch (error) {
    if (error.statusCode) {
      sendJson(response, error.statusCode, { error: error.message });
      return;
    }
    console.error('Order API error:', error);
    sendJson(response, 500, { error: 'Unable to process the order request.' });
  }
});

server.on('error', (error) => {
  console.error('Unable to start the local orders server:', error);
  process.exitCode = 1;
});

ensureOrdersFile()
  .then(() => {
    server.listen(PORT, HOST, () => {
      console.log(`Local orders API listening at http://${HOST}:${PORT}`);
      console.log(`Order records will be saved to ${ORDERS_FILE}`);
    });
  })
  .catch((error) => {
    console.error('Unable to initialize order storage:', error);
    process.exitCode = 1;
  });
