# Rexroth Torque Viewer

Aplicação web em React para visualizar curvas de torque × ângulo exportadas das ferramentas Rexroth.

## Pré-requisitos

- Node.js 18+
- npm 9+

## Instalação

```bash
npm install
```

## Desenvolvimento

```bash
npm run dev
```

O comando acima inicia o servidor de desenvolvimento do Vite. A aplicação ficará disponível em `http://localhost:5173`.

## Build de produção

```bash
npm run build
```

O bundle otimizado ficará disponível em `dist/`. Para pré-visualizar o resultado final:

```bash
npm run preview
```

## Uso

1. Exporte o arquivo JSON (geralmente com extensão `.txt`) da chave/central Rexroth.
2. Arraste e solte o arquivo na área indicada ou utilize o seletor de arquivos.
3. A aplicação exibirá o resumo do aperto e o gráfico Torque × Ângulo.
