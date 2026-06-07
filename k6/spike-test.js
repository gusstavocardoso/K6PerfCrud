import { runScenario } from './scenario.js';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.2/index.js';

export const options = {
  stages: [
    { duration: '10s', target: 500 }, // Rampa explosiva de subida para 500 VUs em 10s
    { duration: '30s', target: 500 }, // Mantém o pico extremo por 30s
    { duration: '10s', target: 0 },   // Desce rapidamente para zero
  ],
  thresholds: {
    http_req_failed: ['rate<0.10'],    // No pico súbito, toleramos até 10% de erros (como filas cheias)
  },
};

export default function () {
  runScenario();
}

export function handleSummary(data) {
  return {
    "summary.html": htmlReport(data),
    "stdout": textSummary(data, { indent: " ", enableColors: true }),
  };
}

