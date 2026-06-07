import { runScenario } from './scenario.js';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.2/index.js';

export const options = {
  stages: [
    { duration: '30s', target: 50 },   // Começa com carga moderada (50 VUs)
    { duration: '30s', target: 100 },  // Aumenta a pressão para 100 VUs
    { duration: '1m', target: 100 },   // Sustenta a carga média
    { duration: '30s', target: 200 },  // Eleva ao nível de estresse (200 VUs)
    { duration: '1m', target: 200 },   // Sustenta estresse máximo para observar limites
    { duration: '30s', target: 0 },    // Rampa de descida e recuperação
  ],
  thresholds: {
    http_req_failed: ['rate<0.05'],    // Sob estresse extremo, toleramos até 5% de erros
    http_req_duration: ['p(95)<300'],  // Limite aceitável de latência de 95% esticado para 300ms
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

