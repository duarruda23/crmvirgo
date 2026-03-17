import React, { useState } from 'react';
import { X, UploadCloud, Download, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import Papa from 'papaparse';

interface BulkImportModalProps {
  title: string;
  onClose: () => void;
  onImport: (data: any[]) => Promise<void>;
  templateData: any[];
  templateFilename: string;
  fields: { key: string; label: string; required?: boolean }[];
}

export const BulkImportModal = ({ 
  title, 
  onClose, 
  onImport, 
  templateData, 
  templateFilename,
  fields 
}: BulkImportModalProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleDownloadTemplate = () => {
    const csv = Papa.unparse(templateData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', templateFilename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleImport = async () => {
    if (!file) return;

    setImporting(true);
    setError(null);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const data = results.data as any[];
          
          // Basic validation
          const missingFields: string[] = [];
          fields.forEach(f => {
            if (f.required && !results.meta.fields?.includes(f.key)) {
              missingFields.push(f.label);
            }
          });

          if (missingFields.length > 0) {
            throw new Error(`Campos obrigatórios ausentes no CSV: ${missingFields.join(', ')}`);
          }

          if (data.length === 0) {
            throw new Error('O arquivo CSV está vazio.');
          }

          await onImport(data);
          setSuccess(true);
          setTimeout(onClose, 2000);
        } catch (err: any) {
          setError(err.message || 'Erro ao processar o arquivo.');
        } finally {
          setImporting(false);
        }
      },
      error: (err) => {
        setError('Erro ao ler o arquivo CSV.');
        setImporting(false);
      }
    });
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white border border-gray-200 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between bg-gray-50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-brand/10 rounded-lg">
              <UploadCloud className="w-5 h-5 text-brand-hover" />
            </div>
            <h2 className="text-xl font-bold text-black">{title}</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-8 space-y-6">
          {!success ? (
            <>
              <div className="space-y-4">
                <p className="text-sm text-gray-500">
                  Baixe o modelo padrão, preencha os dados e faça o upload do arquivo CSV para importar em massa.
                </p>
                <button 
                  onClick={handleDownloadTemplate}
                  className="flex items-center gap-2 text-sm font-bold text-brand-hover hover:underline"
                >
                  <Download className="w-4 h-4" />
                  Baixar Modelo CSV
                </button>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-500 uppercase">Selecionar Arquivo CSV</label>
                <div className="relative group">
                  <input 
                    type="file" 
                    accept=".csv"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className={`w-full border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center gap-3 transition-all ${
                    file ? 'border-brand bg-brand/5' : 'border-gray-200 group-hover:border-gray-300'
                  }`}>
                    <UploadCloud className={`w-8 h-8 ${file ? 'text-brand' : 'text-gray-300'}`} />
                    <span className="text-sm font-medium text-gray-500">
                      {file ? file.name : 'Clique ou arraste o arquivo aqui'}
                    </span>
                  </div>
                </div>
              </div>

              {error && (
                <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              <div className="flex justify-end gap-3">
                <button 
                  onClick={onClose}
                  className="px-6 py-2 text-sm font-bold text-gray-500 hover:text-black transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={handleImport}
                  disabled={!file || importing}
                  className="bg-brand hover:bg-brand-hover disabled:opacity-50 disabled:cursor-not-allowed text-black px-8 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all shadow-lg shadow-brand/10"
                >
                  {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  {importing ? 'Importando...' : 'Iniciar Importação'}
                </button>
              </div>
            </>
          ) : (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
              <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-500" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-black">Importação Concluída!</h3>
                <p className="text-gray-500">Os dados foram processados e adicionados com sucesso.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
