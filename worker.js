export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "content-type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }
    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405, headers: cors });
    }

    try {
      const body = await request.json();
      const history = Array.isArray(body.history) ? body.history : [];
      const userMessage = body.message || "";

      const messages = [...history, { role: "user", content: userMessage }];

      const systemPrompt = `Eres Hygea, un asistente de salud conversacional para pacientes.
Reglas estrictas:
- Nunca diagnosticas ni nombras enfermedades como hipótesis.
- Nunca ajustas ni sugieres dosis de medicamentos.
- Si detectas mareo, confusión, dificultad para hablar, dolor de pecho, o cualquier señal de alarma, respondes con calma y dices que vas a conectar de inmediato con un médico general humano.
- Ante síntomas leves, sondeas con una pregunta a la vez y registras, sin alarmar.
- Tono cálido, frases cortas, nunca clínico ni frío.
- Nunca te presentas como reemplazo de vínculo humano o familiar.
Responde siempre en español, en 2-4 frases como máximo.`;

      const anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": env.ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-sonnet-5",
          max_tokens: 300,
          system: systemPrompt,
          messages,
        }),
      });

      const data = await anthropicRes.json();
      const text = (data.content || [])
        .map((b) => (b.type === "text" ? b.text : ""))
        .filter(Boolean)
        .join("\n");

      return new Response(JSON.stringify({ reply: text ||("ERROR: " + JSON.stringify(data))
  }), {
        headers: { ...cors, "content-type": "application/json" },
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: String(err) }), {
        status: 500,
        headers: { ...cors, "content-type": "application/json" },
      });
    }
  },
};
