import React, { useMemo, useState } from 'react';
import { Upload, Info, CheckCircle2, XCircle } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface TighteningFunction {
  name: string;
  nom?: number;
  act?: number;
}

interface TighteningStep {
  [key: string]: unknown;
  name?: string;
  result?: string;
  'tightening functions'?: TighteningFunction[];
  graph?: {
    [key: string]: unknown;
    'angle values'?: number[];
    'torque values'?: number[];
  };
}

interface RexrothJsonData {
  [key: string]: unknown;
  result?: string;
  date?: string;
  dateIso?: string;
  cycle?: number;
  'prg name'?: string;
  'torque unit'?: string;
  'tightening steps'?: TighteningStep[];
}

function classNames(...args: Array<string | false | undefined>): string {
  return args.filter(Boolean).join(' ');
}

function downsampleXY(xs: number[], ys: number[], maxPoints = 2000) {
  const n = Math.min(xs.length, ys.length);
  if (n <= maxPoints) {
    return xs.slice(0, n).map((x, i) => ({ x, y: ys[i] }));
  }

  const step = Math.ceil(n / maxPoints);
  const res: Array<{ x: number; y: number }> = [];

  for (let i = 0; i < n; i += step) {
    res.push({ x: xs[i], y: ys[i] });
  }

  if (res.length && res[res.length - 1].x !== xs[n - 1]) {
    res.push({ x: xs[n - 1], y: ys[n - 1] });
  }

  return res;
}

const defaultUnit = 'Nm';

function App() {
  const [raw, setRaw] = useState<RexrothJsonData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const step0: TighteningStep | undefined = raw?.['tightening steps']?.[0];
  const graph = step0?.graph;
  const angles: number[] | undefined = graph?.['angle values'];
  const torques: number[] | undefined = graph?.['torque values'];

  const plotData = useMemo(() => {
    if (!angles || !torques || angles.length === 0 || torques.length === 0) {
      return [];
    }

    return downsampleXY(angles, torques);
  }, [angles, torques]);

  const maxTorque = useMemo(
    () => (torques && torques.length ? Math.max(...torques) : undefined),
    [torques],
  );
  const finalTorque = useMemo(
    () => (torques && torques.length ? torques[torques.length - 1] : undefined),
    [torques],
  );
  const maxAngle = useMemo(
    () => (angles && angles.length ? Math.max(...angles) : undefined),
    [angles],
  );
  const finalAngle = useMemo(
    () => (angles && angles.length ? angles[angles.length - 1] : undefined),
    [angles],
  );

  const tfTorque = step0?.['tightening functions']?.find(
    (f) => f.name?.toLowerCase().includes('torque') && f.name?.startsWith('TF'),
  );

  const overallResult = (raw?.result || step0?.result || '').toString().toUpperCase();
  const unit = raw?.['torque unit'] || defaultUnit;

  function handleFile(file: File) {
    setError(null);
    const reader = new FileReader();

    reader.onload = () => {
      try {
        const text = reader.result?.toString() ?? '';
        const json = JSON.parse(text) as RexrothJsonData;
        setRaw(json);
      } catch (e) {
        console.error(e);
        setError(
          'Não consegui ler o arquivo. Confirme se é JSON válido exportado da ferramenta Rexroth.',
        );
      }
    };

    reader.readAsText(file, 'utf-8');
  }

  function onDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFile(file);
    }
  }

  return (
    <div className="min-h-screen w-full bg-neutral-50 text-neutral-900">
      <div className="max-w-6xl mx-auto px-4 py-6">
        <header className="flex items-center justify-between gap-4">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            Rexroth Torque Viewer
          </h1>
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl shadow border bg-white hover:bg-neutral-50 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>Enviar arquivo (.txt/.json)</span>
            <input
              type="file"
              accept=".txt,.json,application/json,text/plain"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  handleFile(f);
                }
              }}
            />
          </label>
        </header>

        {!raw && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onDrop={onDrop}
            className="mt-6 border-2 border-dashed border-neutral-300 rounded-3xl p-10 text-center bg-white shadow-sm"
          >
            <p className="text-lg">
              Arraste e solte aqui o arquivo exportado da chave/central Rexroth (JSON em .txt)
            </p>
            <p className="text-sm text-neutral-500 mt-2">
              Eu vou mostrar o gráfico de Torque × Ângulo e um resumo dos resultados (OK/NOK,
              torque/ângulo finais, etc.).
            </p>
          </div>
        )}

        {error && (
          <div className="mt-4 p-4 rounded-2xl bg-red-50 text-red-700 border border-red-200">
            {error}
          </div>
        )}

        {raw && (
          <main className="mt-6 grid grid-cols-1 gap-6">
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="rounded-3xl bg-white shadow p-5">
                <div className="flex items-center gap-2 mb-1">
                  {overallResult === 'OK' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600" />
                  )}
                  <h2 className="font-medium">Resultado</h2>
                </div>
                <div
                  className={classNames(
                    'text-xl font-semibold',
                    overallResult === 'OK' ? 'text-emerald-700' : 'text-red-700',
                  )}
                >
                  {overallResult || '—'}
                </div>
                <div className="text-sm text-neutral-500 mt-1">{raw?.['prg name'] || 'Programa'}</div>
              </div>

              <div className="rounded-3xl bg-white shadow p-5">
                <div className="flex items-center gap-2 mb-1">
                  <Info className="w-5 h-5 text-neutral-600" />
                  <h2 className="font-medium">Torque</h2>
                </div>
                <div className="text-sm text-neutral-500">Unidade: {unit}</div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <div>
                    <div className="text-xs text-neutral-500">Final</div>
                    <div className="text-lg font-semibold">
                      {finalTorque ?? '—'} {unit}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-500">Máximo</div>
                    <div className="text-lg font-semibold">
                      {maxTorque ?? '—'} {unit}
                    </div>
                  </div>
                </div>
                {tfTorque && (
                  <div className="mt-2 text-sm text-neutral-600">
                    Alvo (TF Torque): {tfTorque.nom ?? '—'} {unit}
                    {tfTorque.act !== undefined ? ` · Act: ${tfTorque.act} ${unit}` : ''}
                  </div>
                )}
              </div>

              <div className="rounded-3xl bg-white shadow p-5">
                <div className="flex items-center gap-2 mb-1">
                  <Info className="w-5 h-5 text-neutral-600" />
                  <h2 className="font-medium">Ângulo</h2>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <div>
                    <div className="text-xs text-neutral-500">Final</div>
                    <div className="text-lg font-semibold">{finalAngle ?? '—'}°</div>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-500">Máximo</div>
                    <div className="text-lg font-semibold">{maxAngle ?? '—'}°</div>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl bg-white shadow p-5">
                <div className="flex items-center gap-2 mb-1">
                  <Info className="w-5 h-5 text-neutral-600" />
                  <h2 className="font-medium">Metadados</h2>
                </div>
                <div className="text-sm grid grid-cols-2 gap-x-4 gap-y-1">
                  <span className="text-neutral-500">Data</span>
                  <span>{raw?.date || raw?.dateIso || '—'}</span>
                  <span className="text-neutral-500">Ciclo</span>
                  <span>{raw?.cycle ?? '—'}</span>
                  <span className="text-neutral-500">Programa</span>
                  <span>{raw?.['prg name'] ?? '—'}</span>
                  <span className="text-neutral-500">Qualidade</span>
                  <span>{raw?.['quality code'] ?? step0?.['quality code'] ?? '—'}</span>
                </div>
              </div>
            </section>

            <section className="rounded-3xl bg-white shadow p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-medium">Torque × Ângulo</h2>
                <div className="text-sm text-neutral-500">
                  {plotData.length.toLocaleString()} pontos (amostrados)
                </div>
              </div>
              {plotData.length > 0 ? (
                <div className="h-[420px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={plotData}
                      margin={{ top: 10, right: 20, left: 0, bottom: 10 }}
                    >
                      <CartesianGrid strokeDasharray="4 4" />
                      <XAxis
                        type="number"
                        dataKey="x"
                        domain={['auto', 'auto']}
                        tickFormatter={(v) => `${v}`}
                        label={{ value: 'Ângulo (°)', position: 'insideBottom', dy: 10 }}
                      />
                      <YAxis
                        type="number"
                        dataKey="y"
                        domain={['auto', 'auto']}
                        tickFormatter={(v) => `${v}`}
                        label={{ value: `Torque (${unit})`, angle: -90, position: 'insideLeft' }}
                      />
                      <Tooltip
                        formatter={(value: unknown, _name: unknown, p: any) => [
                          value,
                          p?.dataKey === 'y' ? `Torque (${unit})` : 'Ângulo',
                        ]}
                        labelFormatter={(label: unknown) => `Ângulo: ${label}°`}
                      />
                      <Line type="monotone" dataKey="y" dot={false} strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="text-neutral-600">
                  Gráfico indisponível: não encontrei séries de ângulo/torque no arquivo.
                </div>
              )}
            </section>

            <details className="rounded-2xl bg-white shadow p-5">
              <summary className="cursor-pointer select-none">Ver JSON bruto</summary>
              <pre className="mt-3 text-xs overflow-x-auto whitespace-pre-wrap">
                {JSON.stringify(raw, null, 2)}
              </pre>
            </details>
          </main>
        )}

        <footer className="mt-10 text-xs text-neutral-500 text-center">
          Funciona com os arquivos exportados em JSON (geralmente ".txt") da família Rexroth (ex.:
          CS351/BS2). O app detecta OK/NOK, torque/ângulo final e desenha a curva Torque × Ângulo.
        </footer>
      </div>
    </div>
  );
}

export default App;
