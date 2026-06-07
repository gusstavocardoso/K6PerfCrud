import { runScenario } from './scenario.js';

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
