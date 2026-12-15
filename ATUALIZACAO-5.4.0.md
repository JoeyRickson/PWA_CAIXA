# SaldoPlan 5.4.0 — Jornada por vigência

## Aplicação incremental (recomendada)
1. Faça um backup JSON pelo SaldoPlan e um commit/cópia do código atual.
2. Extraia `SaldoPlan-5.4.0-patch.zip` na raiz do projeto PWA_CAIXA, mantendo as subpastas. Substitua somente os arquivos do ZIP. Preserve `.env.local`, `.git`, configurações locais e dados existentes.
3. Execute `node tests/work-schedules.test.cjs` (18 cenários). O `npm test` completo tem uma falha preexistente em `tests/market-v531.test.cjs:24`, reproduzida no ZIP original; as demais suítes executadas separadamente passaram.
4. Publique pelo fluxo habitual (Git/Vercel). Após carregar a v5.4.0, abra Simulação de folha → Jornadas de trabalho → Ativar 14–31/12/2026 → confirme. A vigência é uma configuração do perfil, não uma regra imposta a todos os usuários.
5. Verifique a competência de janeiro/2027: a regra preexistente do fechamento envia ocorrências de 10/12 em diante para a competência seguinte. A jornada é escolhida pela data da ocorrência, não pela competência.

## Regras
- Até 13/12/2026: cálculo legado de intervalos de HE permanece intacto; não há recálculo com nova jornada.
- 14–31/12/2026: dias úteis 07:30–16:54, 60 min de intervalo, 8h24/dia e 42h/semana. Registros de dias úteis contam somente o tempo fora do horário; marque a exceção quando o tempo trabalhado dentro da jornada deve ser considerado HE.
- Sábados continuam HE 50%, domingos e feriados marcados continuam HE 100%; a classificação usa a data inicial do registro, como antes. Registros que atravessam a meia-noite mantêm a data inicial e não são divididos em ocorrências distintas.
- A partir de 01/01/2027: não há horário presumido após ativar a vigência. É possível cadastrar uma nova vigência sem sobreposição. Enquanto não houver cadastro, registre apenas o intervalo de HE (cálculo manual anterior).
- Divisor salarial (220h se já configurado), DSR, percentuais, tabelas de impostos, competência e dados não são alterados por esta atualização. Confirme com RH se houver outras mudanças.
- Não foram realizados deploy real, teste em navegador autenticado ou teste de sincronização em Firebase de produção. A atualização não inclui segredos, dependências instaladas ou metadados Git.
