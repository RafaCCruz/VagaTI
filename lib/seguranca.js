// Validações de segurança usadas pelo processo principal (sem Electron, fáceis de testar)

const path = require('path');

// só links http(s) podem ser abertos no navegador; devolve a URL normalizada ou null
function urlSegura(url) {
  try {
    const u = new URL(String(url));
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

// true se "alvo" está dentro de "raiz" (e não é a própria raiz).
// Compara por caminho relativo: "C:\\VagaTI-x" não conta como dentro de "C:\\VagaTI".
function dentroDaPasta(raiz, alvo) {
  const rel = path.relative(path.resolve(raiz), path.resolve(alvo));
  return !!rel && !rel.startsWith('..') && !path.isAbsolute(rel);
}

module.exports = { urlSegura, dentroDaPasta };
