import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, 
  Upload, 
  X, 
  CheckCircle2, 
  FileText, 
  Image as ImageIcon,
  Loader2,
  Paperclip,
  Trash2
} from 'lucide-react';
import { collection, addDoc, doc, getDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';

interface FormState {
  name: string;
  email: string;
  phone: string;
  projectType: string;
  description: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  phone?: string;
  projectType?: string;
  description?: string;
}

export default function ContactForm() {
  const [formData, setFormData] = useState<FormState>({
    name: '',
    email: '',
    phone: '',
    projectType: '',
    description: '',
  });

  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [hostingerConfig, setHostingerConfig] = useState<{
    uploadUrl: string;
    secretToken: string;
    useUpload: boolean;
  } | null>(null);

  useEffect(() => {
    const fetchStorageConfig = async () => {
      try {
        const snap = await getDoc(doc(db, "configs", "hostinger_storage"));
        if (snap.exists()) {
          const sData = snap.data();
          setHostingerConfig({
            uploadUrl: sData.uploadUrl || "",
            secretToken: sData.secretToken || "",
            useUpload: !!sData.useUpload,
          });
        }
      } catch (error) {
        console.error("Error reading Hostinger config in ContactForm:", error);
      }
    };
    fetchStorageConfig();
  }, []);

  const getProjectTypeLabel = (type: string) => {
    switch (type) {
      case "construction": return "Construção Civil";
      case "renovation": return "Remodelação";
      case "ferro-cofragem": return "Cofragem";
      case "engineering": return "Engenharia e Projetos";
      default: return type || "Geral";
    }
  };

  const validate = (): boolean => {
    const newErrors: FormErrors = {};
    if (!formData.name.trim()) newErrors.name = 'O nome é obrigatório';
    if (!formData.email.trim()) {
      newErrors.email = 'O email é obrigatório';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email inválido';
    }
    if (!formData.phone.trim()) newErrors.phone = 'O telefone é obrigatório';
    if (!formData.projectType) newErrors.projectType = 'Selecione o tipo de projeto';
    if (!formData.description.trim()) newErrors.description = 'Descreva seu projeto';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormErrors]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setFiles(prev => [...prev, ...newFiles]);
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    const uploadedUrls: string[] = [];

    try {
      // 1. Handle file uploads (either to Hostinger if active, or fallback base64 if small enough)
      if (files.length > 0) {
        if (hostingerConfig?.useUpload && hostingerConfig?.uploadUrl) {
          for (const file of files) {
            try {
              const bodyData = new FormData();
              bodyData.append("file", file);
              bodyData.append("token", hostingerConfig.secretToken);

              const response = await fetch(hostingerConfig.uploadUrl, {
                method: "POST",
                headers: {
                  "X-Auth-Token": hostingerConfig.secretToken,
                },
                body: bodyData,
              });

              if (response.ok) {
                const resJson = await response.json();
                if (resJson.success && resJson.url) {
                  uploadedUrls.push(resJson.url);
                } else {
                  console.error("Hostinger upload response field failed:", resJson.error);
                }
              } else {
                console.error(`Hostinger upload failed for ${file.name}: status ${response.status}`);
              }
            } catch (err) {
              console.error(`Failed uploading ${file.name} to Hostinger:`, err);
            }
          }
        } else {
          // Local fallback: read files under 800KB to base64
          for (const file of files) {
            if (file.size > 800000) {
              console.warn(`File ${file.name} is too big for local Base64 storage. Ignored.`);
              continue;
            }
            try {
              const dataUrl = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = (ev) => resolve(ev.target?.result as string);
                reader.onerror = () => reject(new Error("File read error"));
                reader.readAsDataURL(file);
              });
              uploadedUrls.push(dataUrl);
            } catch (err) {
              console.error(`Failed to read file ${file.name} as base64:`, err);
            }
          }
        }
      }

      // 2. Add lead into the requests collection
      await addDoc(collection(db, "requests"), {
        propertyId: "contact_form_budget_request",
        propertyTitle: `Orçamento: ${getProjectTypeLabel(formData.projectType)}`,
        userName: formData.name,
        userEmail: formData.email,
        userPhone: formData.phone,
        message: formData.description,
        status: "pending",
        attachedUrls: uploadedUrls,
        projectType: formData.projectType,
        createdAt: serverTimestamp(),
      });

      setIsSuccess(true);
      setFormData({
        name: '',
        email: '',
        phone: '',
        projectType: '',
        description: '',
      });
      setFiles([]);
    } catch (error: any) {
      console.error("Error submitting contact form to firestore:", error);
      alert("Ocorreu um erro ao submeter a solicitação. Por favor, tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white/5 backdrop-blur-md border border-brand-primary/20 rounded-[32px] p-8 md:p-12 flex flex-col items-center text-center space-y-6"
      >
        <div className="w-16 h-16 md:w-20 md:h-20 bg-brand-primary/20 rounded-full flex items-center justify-center text-brand-primary mb-2 shadow-[0_0_30px_rgba(0,174,239,0.3)]">
          <CheckCircle2 size={32} />
        </div>
        <h3 className="text-2xl md:text-3xl font-display font-black text-white uppercase tracking-tighter">Mensagem Enviada!</h3>
        <p className="text-white/60 font-medium max-w-sm">
          Obrigado pelo seu contacto. A nossa equipa técnica irá analisar os seus dados e responderemos no prazo de 24 horas úteis.
        </p>
        <button 
          onClick={() => setIsSuccess(false)}
          className="mt-4 bg-brand-primary text-brand-dark px-8 py-4 rounded-sm font-black text-[10px] uppercase tracking-[0.2em] hover:brightness-110 transition-all shadow-xl"
        >
          Enviar Outra Mensagem
        </button>
      </motion.div>
    );
  }

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Name */}
          <div className="space-y-2">
            <label className="text-[10px] font-mono font-bold text-brand-primary uppercase tracking-[0.2em] ml-1">Nome Completo</label>
            <input 
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="Ex: João Silva"
              className={`w-full bg-white/5 border ${errors.name ? 'border-red-500/50' : 'border-white/10'} rounded-sm px-5 py-4 text-white font-medium focus:outline-none focus:border-brand-primary transition-colors placeholder:text-white/20`}
            />
            {errors.name && <span className="text-[9px] font-mono text-red-400 uppercase tracking-widest">{errors.name}</span>}
          </div>

          {/* Email */}
          <div className="space-y-2">
            <label className="text-[10px] font-mono font-bold text-brand-primary uppercase tracking-[0.2em] ml-1">E-mail</label>
            <input 
              type="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              placeholder="joao@email.com"
              className={`w-full bg-white/5 border ${errors.email ? 'border-red-500/50' : 'border-white/10'} rounded-sm px-5 py-4 text-white font-medium focus:outline-none focus:border-brand-primary transition-colors placeholder:text-white/20`}
            />
            {errors.email && <span className="text-[9px] font-mono text-red-400 uppercase tracking-widest">{errors.email}</span>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Phone */}
          <div className="space-y-2">
            <label className="text-[10px] font-mono font-bold text-brand-primary uppercase tracking-[0.2em] ml-1">Telefone / WhatsApp</label>
            <input 
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleInputChange}
              placeholder="+351 911 163 406"
              className={`w-full bg-white/5 border ${errors.phone ? 'border-red-500/50' : 'border-white/10'} rounded-sm px-5 py-4 text-white font-medium focus:outline-none focus:border-brand-primary transition-colors placeholder:text-white/20`}
            />
            {errors.phone && <span className="text-[9px] font-mono text-red-400 uppercase tracking-widest">{errors.phone}</span>}
          </div>

          {/* Project Type */}
          <div className="space-y-2">
            <label className="text-[10px] font-mono font-bold text-brand-primary uppercase tracking-[0.2em] ml-1">Tipo de Serviço</label>
            <select 
              name="projectType"
              value={formData.projectType}
              onChange={handleInputChange}
              className={`w-full bg-brand-dark border ${errors.projectType ? 'border-red-500/50' : 'border-white/10'} rounded-sm px-5 py-4 text-white font-medium focus:outline-none focus:border-brand-primary transition-colors appearance-none cursor-pointer`}
            >
              <option value="" className="bg-brand-dark">Selecione uma opção</option>
              <option value="construction" className="bg-brand-dark">Construção Civil</option>
              <option value="renovation" className="bg-brand-dark">Remodelação</option>
              <option value="ferro-cofragem" className="bg-brand-dark">Cofragem</option>
              <option value="engineering" className="bg-brand-dark">Engenharia e Projetos</option>
              <option value="other" className="bg-brand-dark">Outro</option>
            </select>
            {errors.projectType && <span className="text-[9px] font-mono text-red-400 uppercase tracking-widest">{errors.projectType}</span>}
          </div>
        </div>

        {/* Description */}
        <div className="space-y-2">
          <label className="text-[10px] font-mono font-bold text-brand-primary uppercase tracking-[0.2em] ml-1">Descrição do Projeto</label>
          <textarea 
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            rows={4}
            placeholder="Conte-nos sobre sua obra, prazos e necessidades específicas..."
            className={`w-full bg-white/5 border ${errors.description ? 'border-red-500/50' : 'border-white/10'} rounded-sm px-5 py-4 text-white font-medium focus:outline-none focus:border-brand-primary transition-colors placeholder:text-white/20 resize-none`}
          />
          {errors.description && <span className="text-[9px] font-mono text-red-400 uppercase tracking-widest">{errors.description}</span>}
        </div>

        {/* File Upload */}
        <div className="space-y-4">
          <label className="text-[10px] font-mono font-bold text-brand-primary uppercase tracking-[0.2em] ml-1 block">Anexar Documentos (Plantas, Fotos, Cadernos de Encargos)</label>
          <div 
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('border-brand-primary'); }}
            onDragLeave={(e) => { e.preventDefault(); e.currentTarget.classList.remove('border-brand-primary'); }}
            onDrop={(e) => {
              e.preventDefault();
              e.currentTarget.classList.remove('border-brand-primary');
              if (e.dataTransfer.files) {
                const newFiles = Array.from(e.dataTransfer.files);
                setFiles(prev => [...prev, ...newFiles]);
              }
            }}
            className="w-full border-2 border-dashed border-white/10 rounded-sm py-10 flex flex-col items-center justify-center cursor-pointer hover:bg-white/5 transition-all group"
          >
            <Upload className="w-10 h-10 text-white/20 group-hover:text-brand-primary transition-colors mb-4" />
            <p className="text-white font-medium mb-1">Clique para selecionar ou arraste arquivos</p>
            <p className="text-[10px] font-mono text-white/40 uppercase tracking-widest">PDF, JPG, PNG, DWG (Máx. 10MB por arquivo)</p>
            <input 
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              multiple
              className="hidden"
            />
          </div>

          {/* File Lists */}
          <AnimatePresence>
            {files.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                {files.map((file, idx) => (
                  <motion.div 
                    key={idx}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex items-center justify-between bg-white/5 border border-white/5 p-3 rounded-sm group"
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="w-8 h-8 rounded-sm bg-brand-primary/10 flex items-center justify-center text-brand-primary shrink-0">
                        {file.type.includes('image') ? <ImageIcon size={14} /> : <FileText size={14} />}
                      </div>
                      <span className="text-xs text-white/70 truncate font-mono">{file.name}</span>
                    </div>
                    <button 
                      type="button"
                      onClick={(e) => { e.stopPropagation(); removeFile(idx); }}
                      className="p-1 hover:text-red-400 text-white/20 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Submit Button */}
        <button 
          type="submit"
          disabled={isSubmitting}
          className="w-full relative overflow-hidden bg-brand-accent text-brand-dark px-8 py-5 md:px-10 md:py-6 rounded-sm font-black uppercase tracking-[0.3em] text-[10px] md:text-[12px] flex items-center justify-center gap-4 group disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_20px_50px_rgba(0,174,239,0.2)]"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>A Processar...</span>
            </>
          ) : (
            <>
              <span>Solicitar Orçamento Técnico</span>
              <Send className="w-5 h-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            </>
          )}
          <div className="absolute -inset-1 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none" />
        </button>

        <p className="text-[10px] font-mono text-white/30 text-center uppercase tracking-widest pt-4">
          Ao enviar, concorda com a nossa política de processamento de dados industriais.
        </p>
      </form>
    </div>
  );
}
