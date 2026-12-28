// Hugging Face Inference Providers (needs the "hf" token; the free plan has a small monthly allowance).
const { getJSON, getBuffer } = require("./http");

const ROUTER = "https://router.huggingface.co";
const CHAT_MODEL = process.env.hf_chat_model || "meta-llama/Llama-3.1-8B-Instruct";
const VISION_MODEL = process.env.hf_vision_model || "google/gemma-3-27b-it";
const IMAGE_MODEL = process.env.hf_image_model || "black-forest-labs/FLUX.1-schnell";

const enabled = () => Boolean(process.env.hf);
const headers = () => ({ Authorization: `Bearer ${process.env.hf}` });

async function chat(messages, { model = CHAT_MODEL, maxTokens = 400 } = {}) {
  const data = await getJSON(`${ROUTER}/v1/chat/completions`, {
    method: "POST",
    headers: headers(),
    body: { model, messages, max_tokens: maxTokens },
    timeout: 60_000,
  });
  return data.choices[0].message.content.trim();
}

const describe = (url) =>
  chat(
    [{ role: "user", content: [{ type: "text", text: "Describe this picture in one or two sentences." }, { type: "image_url", image_url: { url } }] }],
    { model: VISION_MODEL }
  );

/** @param {{ model?: string, avoid?: string }} [options] */
const draw = (prompt, { model = IMAGE_MODEL, avoid } = {}) =>
  getBuffer(`${ROUTER}/hf-inference/models/${model}`, {
    method: "POST",
    headers: { ...headers(), Accept: "image/png" },
    body: { inputs: prompt, ...(avoid ? { parameters: { negative_prompt: avoid } } : {}) },
    timeout: 120_000,
  });

const MISSING_KEY = "This command needs a free token from https://huggingface.co/settings/tokens in the `hf` setting.";

module.exports = { MISSING_KEY, enabled, chat, describe, draw };
