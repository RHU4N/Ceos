import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import IoTDashboard from "../presentation/iot/IoTDashboard";
import { iotApi } from "../infrastructure/api/iotApi";

jest.mock("../presentation/context/AuthContext", () => {
  const user = { id: "test-owner" };
  return { useAuth: () => ({ user }) };
});
jest.mock("../infrastructure/api/iotApi", () => ({
  iotApi: { get: jest.fn(), post: jest.fn(), patch: jest.fn() },
}));
afterEach(() => jest.clearAllMocks());

const station = {
  deviceId: "ceos-sala",
  nome: "Estação da sala",
  status: "ACTIVE",
  conexao: "DESCONECTADO",
  ultimoContato: "2026-12-01T10:00:00Z",
  sensores: [
    { sensorId: "dht22-temperatura", nome: "Temperatura DHT22", tipo: "temperatura", unidade: "C" },
    { sensorId: "dht22-umidade", nome: "Umidade DHT22", tipo: "umidade", unidade: "%" },
  ],
  capacidades: { supportsPush: true, supportsOnDemand: true, supportsCommandPolling: true },
};

function mockDevices(devices) {
  iotApi.get.mockImplementation(async (path) => {
    if (path === "/iot/devices") return { data: devices };
    if (path === "/iot/requests") return { data: { items: [], pagination: { totalPages: 0 } } };
    if (path.endsWith("/dashboard")) return { data: [] };
    return { data: [], pagination: { page: 1, total: 0, totalPages: 0 } };
  });
}

const renderAt = (url) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <IoTDashboard />
    </MemoryRouter>,
  );

test("conta sem dispositivos vê orientação e um único botão para começar", async () => {
  mockDevices([]);
  renderAt("/iot");
  expect(await screen.findByRole("heading", { name: "Nenhum dispositivo ainda" })).toBeTruthy();
  // Sem seletor vazio de dispositivos nem telas técnicas.
  expect(screen.queryByLabelText("Dispositivo")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Adicionar meu primeiro dispositivo" }));
  expect(await screen.findByLabelText(/Usar o simulador/)).toBeTruthy();
});

test("a interface não oferece cadastro manual, tokens nem rotação de credencial", async () => {
  mockDevices([station]);
  renderAt("/iot?tab=add");
  await screen.findByRole("heading", { name: "Adicionar dispositivo" });
  expect(screen.queryByText(/Configuração manual/)).toBeNull();
  expect(document.body.textContent).not.toMatch(/token|JSON/i);
  fireEvent.click(screen.getByRole("button", { name: "Painel" }));
  expect(await screen.findByRole("heading", { name: "Estação da sala" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Rotacionar/ })).toBeNull();
});

test("dispositivo sem comunicação recente aparece desconectado, com o que fazer e atalho para o ponto de orvalho", async () => {
  mockDevices([station]);
  renderAt("/iot");
  expect(await screen.findByText("Desconectado")).toBeTruthy();
  expect(screen.getByText(/digite o novo código em Adicionar dispositivo: ele será reconhecido/)).toBeTruthy();
  // Um único dispositivo: já selecionado, sem seletor.
  expect(screen.queryByLabelText("Dispositivo")).toBeNull();
  expect(
    screen.getByRole("link", { name: "Calcular o ponto de orvalho com estas medições" }).getAttribute("href"),
  ).toBe("/fisica/termologia/ponto-de-orvalho?fonte=iot");
});

test("histórico mostra o nome do sensor e filtra por uma lista, sem identificadores técnicos", async () => {
  const row = {
    id: "m1",
    deviceId: "ceos-sala",
    sensorId: "dht22-temperatura",
    sensorTipo: "temperatura",
    valor: 24,
    unidade: "C",
    timestamp: "2026-12-01T10:00:00Z",
    metadata: { eventId: "ev1" },
  };
  iotApi.get.mockImplementation(async (path) => {
    if (path === "/iot/devices") return { data: [station] };
    if (path === "/iot/requests") return { data: { items: [], pagination: { totalPages: 0 } } };
    if (path.endsWith("/dashboard")) return { data: [] };
    return { data: [row], pagination: { page: 1, total: 1, totalPages: 1 } };
  });
  renderAt("/iot?tab=history");
  expect(await screen.findByText("Temperatura DHT22 · Temperatura")).toBeTruthy();
  expect(document.body.textContent).not.toContain("ceos-sala");
  expect(document.body.textContent).not.toContain("dht22-temperatura");
  const sensor = screen.getByLabelText("Sensor");
  expect(sensor.tagName).toBe("SELECT");
  fireEvent.change(sensor, { target: { value: "dht22-umidade" } });
  await screen.findByText("Temperatura DHT22 · Temperatura");
  expect(iotApi.get).toHaveBeenCalledWith("/iot/measurements", expect.objectContaining({ sensorId: "dht22-umidade" }));
});
