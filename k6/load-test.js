import { runScenario } from './scenario.js';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.2/index.js';

export const options = {
  stages: [
    { duration: '30s', target: 50 },  // Rampa de subida até 50 usuários
    { duration: '1m', target: 50 },   // Mantém 50 usuários em carga contínua
    { duration: '15s', target: 0 },   // Rampa de descida até desativar
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],    // Taxa de erros deve ser inferior a 1%
    http_req_duration: ['p(95)<150'],  // 95% das requisições devem responder em menos de 150ms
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

