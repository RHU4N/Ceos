import React, { useState } from "react";
import { iotApi } from "../../infrastructure/api/iotApi";
import {
  WOKWI_SIMULATOR_URL,
  PHYSICAL_DEVICE_GUIDE_URL,
  formatPairingCode,
  isPairingCodeComplete,
  sensorType,
  unit,
} from "./presentation";

// Associação em uma tela: 1. ligar o dispositivo (simulador ou ESP32), 2. digitar o código,
// 3. confirmar. Nenhum token é exibido ou copiado; a credencial vai direto da API para o
// dispositivo. Um equipamento que reiniciou é reconhecido e a reconexão já vem escolhida.
const SOURCES = [
  {
    value: "simulator",
    title: "Usar o simulador",
    detail: "Estação meteorológica pronta no Wokwi. Não precisa de equipamento.",
  },
  {
    value: "physical",
    title: "Tenho um dispositivo",
    detail: "ESP32 com o programa do CEOS já instalado.",
  },
];

function SourceSteps({ source }) {
  if (source === "simulator")
    return (
      <ol className="iot-steps">
        <li>
          <a href={WOKWI_SIMULATOR_URL} target="_blank" rel="noopener noreferrer">
            Abra a estação meteorológica no Wokwi
          </a>{" "}
          (abre em outra aba).
        </li>
        <li>Clique no botão ▶ verde para iniciar a simulação.</li>
        <li>
          Em cerca de 30 segundos aparece <strong>ASSOCIAR ESTE DISPOSITIVO</strong> e um código, na
          parte de baixo da página. Digite esse código aqui.
        </li>
      </ol>
    );
  if (source === "physical")
    return (
      <>
        <ol className="iot-steps">
          <li>Ligue o ESP32 e aguarde cerca de 30 segundos.</li>
          <li>O código de associação aparece no monitor serial (ou na tela do aparelho).</li>
          <li>Digite esse código aqui.</li>
        </ol>
        <p className="iot-hint">
          O aparelho precisa estar com o programa do CEOS e com a rede Wi-Fi configurada.{" "}
          <a href={PHYSICAL_DEVICE_GUIDE_URL} target="_blank" rel="noopener noreferrer">
            Como preparar um ESP32
          </a>
        </p>
      </>
    );
  return null;
}

export default function IoTPairDevice({ onPaired }) {
  const [source, setSource] = useState("");
  const [code, setCode] = useState("");
  const [preview, setPreview] = useState(null);
  const [nome, setNome] = useState("");
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function lookup(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await iotApi.post("/iot/claims/lookup", { code });
      const recognized = r.data.reconnectable?.find((d) => d.deviceId === r.data.recognizedDeviceId);
      setPreview(r.data);
      setTarget(recognized?.deviceId || "");
      setNome(recognized?.nome || r.data.nomeSugerido || "");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function confirm(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await iotApi.post("/iot/claims/confirm", {
        code,
        nome,
        ...(target && { deviceId: target }),
      });
      setPreview(null);
      setCode("");
      onPaired(r.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!preview)
    return (
      <form className="iot-panel iot-pair" onSubmit={lookup}>
        <h2>Adicionar dispositivo</h2>
        <fieldset className="iot-choice">
          <legend>1. Ligue o dispositivo</legend>
          {SOURCES.map((option) => (
            <label key={option.value} className="iot-choice-option">
              <input
                type="radio"
                name="iot-source"
                value={option.value}
                checked={source === option.value}
                onChange={() => setSource(option.value)}
              />
              <span>
                <strong>{option.title}</strong>
                <small>{option.detail}</small>
              </span>
            </label>
          ))}
        </fieldset>
        <SourceSteps source={source} />
        <p className="iot-step-label">2. Digite o código</p>
        <label className="iot-code-field">
          Código exibido no dispositivo
          <input
            className="iot-code"
            value={code}
            onChange={(e) => setCode(formatPairingCode(e.target.value))}
            placeholder="XXXX-XXXX"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck="false"
            maxLength="9"
            aria-describedby="iot-code-help"
            required
          />
        </label>
        <small id="iot-code-help">
          8 letras e números; o hífen entra sozinho. O código vale 10 minutos; se expirar, o
          dispositivo mostra outro.
        </small>
        {error && <p className="iot-error" role="alert">{error}</p>}
        <button disabled={busy || !isPairingCodeComplete(code)}>
          {busy ? "Verificando…" : "Continuar"}
        </button>
      </form>
    );

  const recognized = preview.reconnectable?.find((d) => d.deviceId === preview.recognizedDeviceId);
  const reconnecting = preview.reconnectable?.find((d) => d.deviceId === target);
  return (
    <form className="iot-panel iot-pair" onSubmit={confirm}>
      <h2>{recognized ? "Dispositivo reconhecido" : "Confirmar dispositivo"}</h2>
      {recognized ? (
        <p className="iot-message">
          Este equipamento já está na sua conta como <strong>“{recognized.nome}”</strong>. Ao
          confirmar, ele volta a enviar medições e o histórico é mantido.
        </p>
      ) : (
        <p>Confira se estes dados correspondem ao equipamento que você ligou.</p>
      )}
      <dl className="iot-pair-details">
        <dt>Modelo</dt>
        <dd>{preview.modelo || preview.tipoDispositivo || "Não informado"}</dd>
        {preview.fabricante && (
          <>
            <dt>Fabricante</dt>
            <dd>{preview.fabricante}</dd>
          </>
        )}
        <dt>Sensores</dt>
        <dd>
          <ul>
            {preview.sensores.map((s) => (
              <li key={s.sensorId}>
                {s.nome} ({sensorType(s.tipo)}, {unit(s.unidade)})
              </li>
            ))}
          </ul>
        </dd>
      </dl>
      {preview.reconnectable?.length > 0 && (
        <fieldset>
          <legend>Como associar</legend>
          {preview.reconnectable.map((d) => (
            <label key={d.deviceId}>
              <input
                type="radio"
                name="iot-target"
                checked={target === d.deviceId}
                onChange={() => {
                  setTarget(d.deviceId);
                  setNome(d.nome);
                }}
              />{" "}
              Reconectar “{d.nome}” (mantém o histórico)
            </label>
          ))}
          <label>
            <input
              type="radio"
              name="iot-target"
              checked={target === ""}
              onChange={() => {
                setTarget("");
                setNome(preview.nomeSugerido || "");
              }}
            />{" "}
            Adicionar como um novo dispositivo
          </label>
        </fieldset>
      )}
      <label>
        Nome do dispositivo
        <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength="80" required />
      </label>
      {error && <p className="iot-error" role="alert">{error}</p>}
      <div className="iot-actions">
        <button disabled={busy}>
          {busy ? "Associando…" : reconnecting ? "Reconectar dispositivo" : "Associar dispositivo"}
        </button>
        <button
          type="button"
          onClick={() => {
            setPreview(null);
            setError("");
          }}
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}
