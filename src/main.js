import * as Waku from "@waku/sdk";
const {
  createLightNode,
  createEncoder,
  createDecoder,
  Protocols,
} = Waku;

// ─── CONFIG ───────────────────────────────────────────────────────────────────
const CONTENT_TOPIC = "/privanote/1/cid-share/proto";

// ⚠️ Apna port-forwarded Codex URL yahan daalo (trailing slash nahi)
const CODEX_API = "https://silver-meme-7vx6gqx45vq92xxx5-8080.app.github.dev/api/codex/v1";

// Waku network config — clusterId:1 is the public Waku network
const NETWORK_CONFIG = { clusterId: 1, shards: [0] };

// ─── DOM REFS ─────────────────────────────────────────────────────────────────
const statusEl     = document.getElementById("status");
const uploadBtn    = document.getElementById("uploadBtn");
const fetchBtn     = document.getElementById("fetchBtn");
const noteInput    = document.getElementById("noteInput");
const cidInput     = document.getElementById("cidInput");
const uploadResult = document.getElementById("uploadResult");
const fetchResult  = document.getElementById("fetchResult");
const feed         = document.getElementById("feed");

// ─── CODEX (Logos Storage) ────────────────────────────────────────────────────
async function codexUpload(text) {
  const blob = new Blob([text], { type: "text/plain" });
  const formData = new FormData();
  formData.append("file", blob, "note.txt");

  const res = await fetch(`${CODEX_API}/data`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) throw new Error(`Codex upload failed: ${res.status} ${res.statusText}`);

  const body = await res.text();
  try {
    const json = JSON.parse(body);
    return json.cid ?? json.id ?? body.trim();
  } catch {
    return body.trim();
  }
}

async function codexFetch(cid) {
  // Try local download first, then network stream
  let res = await fetch(`${CODEX_API}/data/${cid}`);
  if (!res.ok) {
    res = await fetch(`${CODEX_API}/data/${cid}/network/stream`);
  }
  if (!res.ok) throw new Error(`Codex fetch failed: ${res.status}`);
  return await res.text();
}

// ─── WAKU (Logos Messaging) ───────────────────────────────────────────────────
let wakuNode, encoder, decoder, subscription;

async function initWaku() {
  try {
    statusEl.textContent = "⏳ Connecting to Logos Messaging (Waku)...";
    statusEl.className   = "status disconnected";

    wakuNode = await createLightNode({
      defaultBootstrap: true,
      networkConfig: NETWORK_CONFIG,
    });

    await wakuNode.start();

    // Wait for peers — timeout after 15s so app doesn't hang
    await Promise.race([
      wakuNode.waitForPeers([Protocols.LightPush, Protocols.Filter]),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Peer timeout")), 15000)
      ),
    ]);

    // encoder/decoder with matching shard config
    encoder = createEncoder({
      contentTopic: CONTENT_TOPIC,
      pubsubTopicShardInfo: NETWORK_CONFIG,
    });
    decoder = createDecoder(CONTENT_TOPIC, NETWORK_CONFIG);

    // Subscribe
    const { error, subscription: sub } = await wakuNode.filter.createSubscription({
      contentTopics: [CONTENT_TOPIC],
    });

    if (error) throw new Error(`Filter error: ${error}`);

    subscription = sub;
    await subscription.subscribe([decoder], handleIncomingCID);

    statusEl.textContent = "✅ Connected to Logos Messaging (Waku)";
    statusEl.className   = "status connected";

  } catch (err) {
    statusEl.textContent = "⚠️ Waku offline — Codex still active";
    statusEl.className   = "status disconnected";
    console.warn("Waku:", err.message);
  } finally {
    uploadBtn.disabled = false;
  }
}

// ─── INCOMING WAKU MESSAGE ────────────────────────────────────────────────────
function handleIncomingCID(wakuMsg) {
  if (!wakuMsg.payload) return;
  let parsed;
  try {
    parsed = JSON.parse(new TextDecoder().decode(wakuMsg.payload));
  } catch { return; }

  const { cid, preview } = parsed;
  if (!cid) return;

  const item = document.createElement("div");
  item.className = "feed-item";
  item.innerHTML = `
    <strong>CID:</strong> ${cid}
    <span class="time">${new Date().toLocaleTimeString()}</span>
    <br/><small style="color:#777">${preview || ""}</small>
  `;
  item.addEventListener("click", () => {
    cidInput.value = cid;
    fetchResult.className = "result hidden";
  });
  feed.prepend(item);
}

// ─── UPLOAD NOTE ─────────────────────────────────────────────────────────────
async function uploadNote() {
  const text = noteInput.value.trim();
  if (!text) return;

  uploadBtn.disabled    = true;
  uploadBtn.textContent = "Uploading...";
  showResult(uploadResult, "⏳ Uploading to Logos Storage (Codex)...", "");

  try {
    const cid = await codexUpload(text);

    let wakuStatus = "⚠️ Waku offline (CID stored locally only)";
    if (wakuNode && encoder) {
      try {
        const payload = new TextEncoder().encode(
          JSON.stringify({ cid, preview: text.slice(0, 60) })
        );
        const result = await wakuNode.lightPush.send(encoder, { payload });
        if (result?.successes?.length > 0) {
          wakuStatus = "📡 Broadcast via Logos Messaging (Waku) ✓";
        }
      } catch (e) {
        console.warn("Waku send failed:", e.message);
      }
    }

    showResult(
      uploadResult,
      `✅ Note stored on Logos Storage!\n\nCID:\n${cid}\n\n${wakuStatus}\n\n────────────────────\nShare this CID with others to retrieve the note.`,
      "success"
    );
    noteInput.value = "";

  } catch (err) {
    showResult(uploadResult, `❌ Codex Error: ${err.message}\n\nIs port 8080 forwarded as Public?`, "error");
    console.error(err);
  } finally {
    uploadBtn.disabled    = false;
    uploadBtn.textContent = "Upload to Codex & Share CID via Waku";
  }
}

// ─── FETCH NOTE ───────────────────────────────────────────────────────────────
async function fetchNote() {
  const cid = cidInput.value.trim();
  if (!cid) return;

  fetchBtn.disabled    = true;
  fetchBtn.textContent = "Fetching...";
  showResult(fetchResult, "⏳ Fetching from Logos Storage (Codex)...", "");

  try {
    const text = await codexFetch(cid);
    showResult(fetchResult, `📄 Note retrieved from Logos Storage:\n\n${text}`, "success");
  } catch (err) {
    showResult(fetchResult, `❌ ${err.message}\n\nIs port 8080 set to Public in Ports tab?`, "error");
  } finally {
    fetchBtn.disabled    = false;
    fetchBtn.textContent = "Fetch Note from Codex";
  }
}

// ─── UTIL ─────────────────────────────────────────────────────────────────────
function showResult(el, msg, type) {
  el.textContent = msg;
  el.className   = `result${type ? " " + type : ""}`;
}

// ─── EVENTS ───────────────────────────────────────────────────────────────────
uploadBtn.addEventListener("click", uploadNote);
fetchBtn.addEventListener("click", fetchNote);

// ─── BOOT ─────────────────────────────────────────────────────────────────────
initWaku();