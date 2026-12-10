import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Building2,
  Plus,
  Trash2,
  Edit,
  LogOut,
  CheckCircle2,
  LayoutDashboard,
  MessageSquare,
  Home,
  Save,
  X,
  Menu,
  MapPin,
  Euro,
  Maximize2,
  Calendar,
  Layers,
  Image as ImageIcon,
  User,
  Phone,
  Mail,
  ArrowRight,
  ShieldCheck,
  Search,
  Users,
  Clock,
  CalendarCheck,
  UserPlus,
  TrendingUp,
  Percent,
  Eye,
  Layers2,
  Construction,
  Settings,
  Database,
  Copy,
  Check,
  Upload as UploadCloud,
  Globe,
  Video,
  FileText,
  ExternalLink,
} from "lucide-react";
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDoc,
  setDoc,
  query,
  orderBy,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth, db } from "../lib/firebase";
import { useAuth } from "../lib/auth";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area,
} from "recharts";

interface Request {
  id: string;
  propertyId: string;
  propertyTitle: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  message: string;
  status: "pending" | "contacted" | "closed";
  createdAt: any;
  attachedUrls?: string[];
}

export interface Property {
  id: string;
  title: string;
  location: string;
  priceRaw: number;
  price: string;
  bedrooms: number;
  bathrooms: number;
  livingRooms?: number;
  area: string;
  type: string;
  year: number;
  status: string;
  images: string[];
  videoUrl?: string; // Optional Property video URL
  lat: number;
  lng: number;
  description: string;
  features: string[];
  createdAt?: any;
  views?: number;
}

export interface Project {
  id: string;
  title: string;
  location: string;
  year: string;
  client: string;
  type: string;
  images: string[];
  videoUrl?: string; // Optional Project video URL
  description?: string;
  createdAt?: any;
  updatedAt?: any;
}

export default function AdminPage({
  onBackToSite,
}: {
  onBackToSite?: () => void;
}) {
  const { user, isAdmin, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<
    "dashboard" | "properties" | "projects" | "requests" | "settings"
  >("dashboard");

  // Hostinger storage configuration and standalone file uploads
  const [hostingerUploadUrl, setHostingerUploadUrl] = useState(() => localStorage.getItem("hostinger_upload_url") || "");
  const [hostingerSecretToken, setHostingerSecretToken] = useState(() => localStorage.getItem("hostinger_secret_token") || "");
  const [useHostingerUpload, setUseHostingerUpload] = useState(() => localStorage.getItem("hostinger_use_upload") === "true");
  const [homeVideoUrl, setHomeVideoUrl] = useState("/portofolio/video_pub2.mp4");
  const [isSavingVideo, setIsSavingVideo] = useState(false);
  const [isSavingHostinger, setIsSavingHostinger] = useState(false);

  const deleteFileFromHostinger = async (fileUrl: string) => {
    if (!useHostingerUpload || !hostingerUploadUrl || !hostingerSecretToken) return;
    if (!fileUrl || !fileUrl.startsWith('http')) return;
    
    try {
      const formData = new FormData();
      formData.append("action", "delete");
      formData.append("fileUrl", fileUrl);
      formData.append("token", hostingerSecretToken);

      await fetch(hostingerUploadUrl, {
        method: "POST",
        headers: {
          "X-Auth-Token": hostingerSecretToken,
        },
        body: formData,
      });
    } catch (error) {
      console.error("Error deleting file from Hostinger:", error);
    }
  };

  const handleSaveHostingerConfig = async () => {
    setIsSavingHostinger(true);
    try {
      await setDoc(doc(db, "configs", "hostinger_storage"), {
        uploadUrl: hostingerUploadUrl,
        secretToken: hostingerSecretToken,
        useUpload: useHostingerUpload,
        updatedAt: serverTimestamp(),
      });
      alert("Configurações do Hostinger guardadas com sucesso no servidor!");
    } catch (e: any) {
      console.error(e);
      alert(`Erro ao guardar no servidor: ${e.message}`);
    } finally {
      setIsSavingHostinger(false);
    }
  };

  const handleSaveHomeVideo = async () => {
    if (!homeVideoUrl) return;
    setIsSavingVideo(true);
    try {
      await setDoc(doc(db, "configs", "main_video"), {
        url: homeVideoUrl,
        updatedAt: serverTimestamp(),
      });
      alert("Vídeo principal da landing page atualizado com sucesso!");
    } catch (e: any) {
      console.error(e);
      alert(`Erro ao guardar vídeo: ${e.message}`);
    } finally {
      setIsSavingVideo(false);
    }
  };

  // Standalone file upload helper
  const [standaloneUploadedUrl, setStandaloneUploadedUrl] = useState("");
  const [isUploadingStandalone, setIsUploadingStandalone] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const copyToClipboard = (text: string, type: "script" | "url") => {
    navigator.clipboard.writeText(text).then(() => {
      if (type === "script") {
        setCopiedScript(true);
        setTimeout(() => setCopiedScript(false), 2500);
      } else {
        setCopiedUrl(true);
        setTimeout(() => setCopiedUrl(false), 2500);
      }
    }).catch(err => {
      console.error("Mecanismo de cópia falhou: ", err);
    });
  };

  const handleStandaloneUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];

    setIsUploadingStandalone(true);
    try {
      if (!hostingerUploadUrl) {
        alert("Por favor, configure o URL do endpoint do Hostinger primeiro nas definições.");
        setIsUploadingStandalone(false);
        return;
      }

      const formDataPayload = new FormData();
      formDataPayload.append("file", file);
      formDataPayload.append("token", hostingerSecretToken);

      const response = await fetch(hostingerUploadUrl, {
        method: "POST",
        headers: {
          "X-Auth-Token": hostingerSecretToken,
        },
        body: formDataPayload,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      if (data.success && data.url) {
        setStandaloneUploadedUrl(data.url);
      } else {
        alert(`Erro do Hostinger: ${data.error || "Erro desconhecido."}`);
      }
    } catch (err: any) {
      console.error(err);
      alert(`Erro ao enviar ficheiro standalone: ${err.message}`);
    } finally {
      setIsUploadingStandalone(false);
    }
  };

  useEffect(() => {
    localStorage.setItem("hostinger_upload_url", hostingerUploadUrl);
  }, [hostingerUploadUrl]);

  useEffect(() => {
    localStorage.setItem("hostinger_secret_token", hostingerSecretToken);
  }, [hostingerSecretToken]);

  useEffect(() => {
    localStorage.setItem("hostinger_use_upload", String(useHostingerUpload));
  }, [useHostingerUpload]);

  // Fetch dynamic configurations once initialized and admin-approved
  useEffect(() => {
    const fetchConfigs = async () => {
      try {
        const docSnap = await getDoc(doc(db, "configs", "main_video"));
        if (docSnap.exists() && docSnap.data().url) {
          setHomeVideoUrl(docSnap.data().url);
        }

        const storageSnap = await getDoc(doc(db, "configs", "hostinger_storage"));
        if (storageSnap.exists()) {
          const sData = storageSnap.data();
          if (sData.uploadUrl) setHostingerUploadUrl(sData.uploadUrl);
          if (sData.secretToken) setHostingerSecretToken(sData.secretToken);
          if (sData.useUpload !== undefined) setUseHostingerUpload(sData.useUpload);
        }
      } catch (error) {
        console.error("Error fetching admin configs:", error);
      }
    };
    if (isAdmin) {
      fetchConfigs();
    }
  }, [isAdmin]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [adminSearchQuery, setAdminSearchQuery] = useState("");

  const filteredProjects = projects.filter(p => 
    p.title.toLowerCase().includes(adminSearchQuery.toLowerCase()) ||
    (p.location && p.location.toLowerCase().includes(adminSearchQuery.toLowerCase()))
  );

  const filteredProperties = properties.filter(p =>
    p.title.toLowerCase().includes(adminSearchQuery.toLowerCase()) ||
    (p.location && p.location.toLowerCase().includes(adminSearchQuery.toLowerCase()))
  );

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isPropertyModalOpen, setIsPropertyModalOpen] = useState(false);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  
  const propertyImagesInputRef = useRef<HTMLInputElement>(null);
  const propertyVideoInputRef = useRef<HTMLInputElement>(null);
  const projectImagesInputRef = useRef<HTMLInputElement>(null);
  const projectVideoInputRef = useRef<HTMLInputElement>(null);
  const standaloneInputRef = useRef<HTMLInputElement>(null);
  
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  
  const [propertyToDelete, setPropertyToDelete] = useState<Property | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [requestToDelete, setRequestToDelete] = useState<Request | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [copiedAttachmentId, setCopiedAttachmentId] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<Property>>({
    title: "",
    location: "Lisboa, Portugal",
    priceRaw: 0,
    bedrooms: 0,
    bathrooms: 0,
    livingRooms: 0,
    area: "0 m²",
    type: "Apartamento",
    year: 2024,
    status: "Disponível",
    images: [""],
    videoUrl: "",
    lat: 38.74,
    lng: -9.14,
    description: "",
    features: [],
  });

  const [projectFormData, setProjectFormData] = useState<Partial<Project>>({
    title: "",
    location: "",
    year: new Date().getFullYear().toString(),
    client: "",
    type: "Obra Nova",
    images: [""],
    videoUrl: "",
    description: "",
  });

  // Auth State
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      fetchProperties();
      fetchProjects();
      fetchRequests();
    }
  }, [isAdmin]);

  const fetchProperties = async () => {
    try {
      const q = query(
        collection(db, "properties"),
        orderBy("createdAt", "desc"),
      );
      const querySnapshot = await getDocs(q);
      const props = querySnapshot.docs.map(
        (doc) => ({ id: doc.id, ...doc.data() }) as Property,
      );
      setProperties(props);
    } catch (error) {
      console.error("Error fetching properties:", error);
    }
  };

  const fetchProjects = async () => {
    try {
      const q = query(
        collection(db, "projects"),
      );
      const querySnapshot = await getDocs(q);
      const projs = querySnapshot.docs.map(
        (doc) => ({ id: doc.id, ...doc.data() }) as Project,
      );
      setProjects(projs);
    } catch (error) {
      console.error("Error fetching projects:", error);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    setIsUploading(true);
    const files = Array.from(e.target.files) as File[];

    try {
      if (useHostingerUpload && hostingerUploadUrl) {
        // Direct Hostinger Upload
        const uploadedUrls: string[] = [];
        for (const file of files) {
          const bodyData = new FormData();
          bodyData.append("file", file);
          bodyData.append("token", hostingerSecretToken);

          const response = await fetch(hostingerUploadUrl, {
            method: "POST",
            headers: {
              "X-Auth-Token": hostingerSecretToken,
            },
            body: bodyData,
          });

          if (!response.ok) {
            const errResult = await response.json().catch(() => ({}));
            throw new Error(errResult.error || `Falha no upload (${response.status})`);
          }

          const result = await response.json();
          if (result.success && result.url) {
            uploadedUrls.push(result.url);
          } else {
            throw new Error(result.error || "A resposta do Hostinger não retornou uma URL válida.");
          }
        }

        if (activeTab === "properties") {
          setFormData((prev) => ({
            ...prev,
            images: [
              ...(prev.images || []).filter((img) => img !== ""),
              ...uploadedUrls,
            ],
          }));
        } else if (activeTab === "projects") {
          setProjectFormData((prev) => ({
            ...prev,
            images: [
              ...(prev.images || []).filter((img) => img !== ""),
              ...uploadedUrls,
            ],
          }));
        }
      } else {
        // Original local resizing + base64 convert
        const processFile = (file: File): Promise<string> => {
          return new Promise((resolve, reject) => {
            const isImageMime = file.type && file.type.startsWith("image/");
            const isImageExt = /\.(jpg|jpeg|png|webp|gif|svg|jfif|bmp)$/i.test(file.name);
            if (!isImageMime && !isImageExt) {
              reject(new Error(`Ficheiro "${file.name}" não é reconhecido como uma imagem válida.`));
              return;
            }
            const reader = new FileReader();
            reader.onload = (event) => {
              const img = new Image();
              img.onload = () => {
                const canvas = document.createElement("canvas");
                let width = img.width;
                let height = img.height;
                const maxSize = 1920; // Full HD dimension to make it extremely sharp and crisp

                if (width > height) {
                  if (width > maxSize) {
                    height *= maxSize / width;
                    width = maxSize;
                  }
                } else {
                  if (height > maxSize) {
                    width *= maxSize / height;
                    height = maxSize;
                  }
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext("2d");
                if (ctx) {
                  ctx.drawImage(img, 0, 0, width, height);
                  const dataUrl = canvas.toDataURL("image/jpeg", 0.88); // Crisp high quality (almost indistinguishable from original)
                  resolve(dataUrl);
                } else {
                  reject(new Error("Falha ao processar canvas"));
                }
              };
              img.onerror = () => reject(new Error("Failed to load image"));
              if (event.target?.result) {
                img.src = event.target.result as string;
              } else {
                reject(new Error("Nenhum resultado lido do arquivo"));
              }
            };
            reader.onerror = () => reject(new Error("Failed to read file"));
            reader.readAsDataURL(file);
          });
        };

        const base64Images = await Promise.all(files.map(processFile));

        if (activeTab === "properties") {
          setFormData((prev) => ({
            ...prev,
            images: [
              ...(prev.images || []).filter((img) => img !== ""),
              ...base64Images,
            ],
          }));
        } else if (activeTab === "projects") {
          setProjectFormData((prev) => ({
            ...prev,
            images: [
              ...(prev.images || []).filter((img) => img !== ""),
              ...base64Images,
            ],
          }));
        }
      }
    } catch (error: any) {
      console.error("Error processing/uploading images:", error);
      alert(`Erro no upload: ${error.message || "Verifique a configuração do Hostinger ou rede."}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: "property" | "project") => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];

    setIsUploading(true);
    try {
      if (useHostingerUpload && hostingerUploadUrl) {
        const bodyData = new FormData();
        bodyData.append("file", file);
        bodyData.append("token", hostingerSecretToken);

        const response = await fetch(hostingerUploadUrl, {
          method: "POST",
          headers: {
            "X-Auth-Token": hostingerSecretToken,
          },
          body: bodyData,
        });

        if (!response.ok) {
          const errResult = await response.json().catch(() => ({}));
          throw new Error(errResult.error || `Falha no upload (${response.status})`);
        }

        const result = await response.json();
        if (result.success && result.url) {
          if (type === "property") {
            setFormData((prev) => ({ ...prev, videoUrl: result.url }));
          } else {
            setProjectFormData((prev) => ({ ...prev, videoUrl: result.url }));
          }
          alert("Vídeo carregado e guardado com sucesso no Hostinger!");
        } else {
          throw new Error(result.error || "A resposta do Hostinger não retornou uma URL válida.");
        }
      } else {
        alert("Para carregar ficheiros de vídeo diretamente, por favor ative e configure o Hostinger na aba 'Configurações' do painel administrativo.");
      }
    } catch (error: any) {
      console.error("Error uploading video:", error);
      alert(`Erro no upload do vídeo: ${error.message || "Verifique a configuração do Hostinger ou rede."}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveImage = (index: number) => {
    if (activeTab === "properties") {
      setFormData((prev) => {
        const newImages = [...(prev.images || [])];
        const removedImage = newImages[index];
        newImages.splice(index, 1);
        if (removedImage) {
          deleteFileFromHostinger(removedImage);
        }
        return { ...prev, images: newImages };
      });
    } else if (activeTab === "projects") {
      setProjectFormData((prev) => {
        const newImages = [...(prev.images || [])];
        const removedImage = newImages[index];
        newImages.splice(index, 1);
        if (removedImage) {
          deleteFileFromHostinger(removedImage);
        }
        return { ...prev, images: newImages };
      });
    }
  };

  const fetchRequests = async () => {
    try {
      const q = query(collection(db, "requests"), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);
      const reqs = querySnapshot.docs.map(
        (doc) => ({ id: doc.id, ...doc.data() }) as Request,
      );
      setRequests(reqs);
    } catch (error) {
      console.error("Error fetching requests:", error);
    }
  };

  // Authentication functions

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    try {
      // Normalize email for sign in
      const normalizedEmail = loginEmail.trim().toLowerCase();
      await signInWithEmailAndPassword(auth, normalizedEmail, loginPassword);
    } catch (error: any) {
      console.error("Login failed:", error);
      setLoginError("Erro de autenticação. Verifique as suas credenciais.");
    }
  };

  const handleLogout = () => signOut(auth);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const pData = {
        ...formData,
        price: new Intl.NumberFormat("pt-PT", {
          style: "currency",
          currency: "EUR",
        })
          .format(formData.priceRaw || 0)
          .replace(/,00/, ""),
        updatedAt: serverTimestamp(),
      };

      // Check size (approximate)
      const estimatedSize = JSON.stringify(pData).length;
      if (estimatedSize > 950000) {
        alert("A propriedade excedeu o limite de tamanho do sistema (1MB). Isto acontece porque as imagens são guardadas dentro do documento. Por favor, tente enviar menos imagens ou reduzir o tamanho das mesmas antes de carregar.");
        return;
      }

      if (editingProperty) {
        await updateDoc(doc(db, "properties", editingProperty.id), pData);
      } else {
        await addDoc(collection(db, "properties"), {
          ...pData,
          createdAt: serverTimestamp(),
        });
      }

      setIsPropertyModalOpen(false);
      setEditingProperty(null);
      resetForm();
      fetchProperties();
    } catch (error: any) {
      console.error("Error saving property:", error);
      alert(`Erro ao guardar propriedade: ${error.message || "Verifique a consola."}`);
    }
  };

  const handleProjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Clean up dynamic ID if it exists in the form data
      const { id, ...restData } = projectFormData as any;
      
      const pData = {
        ...restData,
        updatedAt: serverTimestamp(),
      };

      // Ensure we don't have empty strings in images array
      if (pData.images) {
        pData.images = pData.images.filter((img: string) => img.trim() !== "");
      }

      // Check size (approximate)
       const estimatedSize = JSON.stringify(pData).length;
       if (estimatedSize > 950000) {
         alert("O projeto excedeu o limite de tamanho do sistema (1MB). Isto acontece porque as imagens são guardadas dentro do documento. Por favor, tente enviar menos imagens ou reduzir o tamanho das mesmas antes de carregar.");
         return;
       }

      if (editingProject) {
        await updateDoc(doc(db, "projects", editingProject.id), pData);
      } else {
        await addDoc(collection(db, "projects"), {
          ...pData,
          createdAt: serverTimestamp(),
        });
      }

      setIsProjectModalOpen(false);
      setEditingProject(null);
      resetProjectForm();
      fetchProjects();
    } catch (error: any) {
      console.error("Error saving project:", error);
      alert(`Erro ao guardar projeto: ${error.message || "Verifique a consola."}`);
    }
  };

  const deleteProperty = (prop: Property) => {
    setPropertyToDelete(prop);
  };

  const confirmDeleteProperty = async () => {
    if (!propertyToDelete) return;
    try {
      if (propertyToDelete.images && propertyToDelete.images.length > 0) {
        propertyToDelete.images.forEach(img => deleteFileFromHostinger(img));
      }
      if (propertyToDelete.videoUrl) {
        deleteFileFromHostinger(propertyToDelete.videoUrl);
      }
      await deleteDoc(doc(db, "properties", propertyToDelete.id));
      setPropertyToDelete(null);
      fetchProperties();
    } catch (error) {
      console.error("Error deleting property:", error);
    }
  };

  const deleteProject = (proj: Project) => {
    setProjectToDelete(proj);
  };

  const confirmDeleteProject = async () => {
    if (!projectToDelete) return;
    try {
      if (projectToDelete.images && projectToDelete.images.length > 0) {
        projectToDelete.images.forEach(img => deleteFileFromHostinger(img));
      }
      if (projectToDelete.videoUrl) {
        deleteFileFromHostinger(projectToDelete.videoUrl);
      }
      await deleteDoc(doc(db, "projects", projectToDelete.id));
      setProjectToDelete(null);
      fetchProjects();
    } catch (error) {
      console.error("Error deleting project:", error);
    }
  };

  const updateRequestStatus = async (id: string, status: string) => {
    await updateDoc(doc(db, "requests", id), { status });
    fetchRequests();
  };

  const deleteRequest = (req: Request) => {
    setRequestToDelete(req);
  };

  const confirmDeleteRequest = async () => {
    if (!requestToDelete) return;
    try {
      await deleteDoc(doc(db, "requests", requestToDelete.id));
      setRequestToDelete(null);
      fetchRequests();
    } catch (error: any) {
      console.error("Error deleting request:", error);
      alert("Erro ao eliminar a solicitação: " + (error.message || error));
    }
  };

  const handleCopyAttachmentUrl = (url: string, indexKey: string) => {
    try {
      navigator.clipboard.writeText(url);
      setCopiedAttachmentId(indexKey);
      setTimeout(() => setCopiedAttachmentId(null), 2000);
    } catch (err) {
      console.error("Copy failed:", err);
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      location: "Lisboa, Portugal",
      priceRaw: 0,
      bedrooms: 0,
      bathrooms: 0,
      livingRooms: 0,
      area: "0 m²",
      type: "Apartamento",
      year: 2024,
      status: "Disponível",
      images: [""],
      videoUrl: "",
      lat: 38.74,
      lng: -9.14,
      description: "",
      features: [],
    });
  };

  const resetProjectForm = () => {
    setProjectFormData({
      title: "",
      location: "",
      year: new Date().getFullYear().toString(),
      client: "",
      type: "Obra Nova",
      images: [""],
      videoUrl: "",
      description: "",
    });
  };

  const openEdit = (prop: Property) => {
    setEditingProperty(prop);
    setFormData({
      ...prop,
      videoUrl: prop.videoUrl || "",
    });
    setIsPropertyModalOpen(true);
  };

  const openEditProject = (proj: Project) => {
    setEditingProject(proj);
    setProjectFormData({
      ...proj,
      videoUrl: proj.videoUrl || "",
    });
    setIsProjectModalOpen(true);
  };

  if (loading)
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col items-center justify-center">
        <div className="w-16 h-1 bg-brand-primary animate-pulse mb-4" />
        <span className="text-white font-mono text-[10px] uppercase tracking-widest">
          A Carregar Painel Admin...
        </span>
      </div>
    );

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-blueprint opacity-10 pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-16 rounded-sm shadow-2xl relative z-10 max-w-md w-full text-center border-t-8 border-brand-primary"
        >
          <div className="w-20 h-20 bg-brand-primary/10 rounded-full flex items-center justify-center mx-auto mb-8">
            <ShieldCheck className="w-10 h-10 text-brand-primary" />
          </div>
          <h2 className="font-display text-4xl font-black text-brand-dark uppercase tracking-tighter mb-4">
            Acesso Restrito
          </h2>
          <p className="text-zinc-500 mb-12 font-medium">
            Este painel é exclusivo para a administração da Objetivo Similar.
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="email"
              placeholder="E-mail"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              required
              className="w-full bg-zinc-50 border border-zinc-200 rounded-sm px-4 py-4 text-sm focus:outline-none focus:border-brand-primary"
            />
            <input
              type="password"
              placeholder="Palavra-passe"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              required
              className="w-full bg-zinc-50 border border-zinc-200 rounded-sm px-4 py-4 text-sm focus:outline-none focus:border-brand-primary"
            />

            {loginError && (
              <p className="text-red-500 text-xs font-black uppercase tracking-widest mt-2">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              className="w-full bg-brand-dark text-white font-black py-4 rounded-sm uppercase tracking-widest text-xs hover:bg-brand-primary transition-all shadow-xl flex items-center justify-center gap-4 mt-6"
            >
              <User className="w-4 h-4" /> Entrar
            </button>
          </form>

          {user && !isAdmin && (
            <div className="mt-8 flex flex-col items-center gap-4">
              <p className="text-red-500 text-[10px] font-black uppercase tracking-widest leading-relaxed">
                Utilizador ({user.email?.toLowerCase()}) não tem permissões de administrador.
              </p>
              <button 
                onClick={handleLogout}
                className="text-[9px] font-black uppercase tracking-widest text-zinc-500 hover:text-brand-dark transition-colors border-b border-zinc-200 pb-1"
              >
                Tentar outra conta / Sair
              </button>
            </div>
          )}

          {onBackToSite && (
            <button
              onClick={onBackToSite}
              className="mt-8 text-[10px] font-black uppercase tracking-widest text-zinc-400 hover:text-brand-dark transition-colors inline-flex items-center gap-2"
            >
              ← Voltar ao Site Público
            </button>
          )}
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col lg:flex-row">
      {/* Admin Sidebar */}
      <aside
        className={`fixed lg:relative lg:flex flex-col w-80 bg-brand-dark text-white z-50 p-10 transition-transform duration-300 inset-y-0 left-0 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        <div className="flex items-center justify-between mb-20">
          <div className="flex items-center gap-3 group">
            <div className="w-12 h-12 bg-brand-primary rounded-sm flex items-center justify-center">
              <span className="text-brand-dark font-display font-black text-xl">
                OS
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-display font-black text-lg tracking-tighter uppercase leading-none">
                Painel de Controlo
              </span>
              <span className="text-[7px] font-mono tracking-widest text-brand-primary font-bold uppercase mt-1">
                v1.2 // SEGURO
              </span>
            </div>
          </div>
          <button
            onClick={() => setIsSidebarOpen(false)}
            className="lg:hidden text-white p-2"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <nav className="flex-1 space-y-4">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`w-full flex items-center gap-4 p-5 rounded-sm transition-all group ${activeTab === "dashboard" ? "bg-brand-primary text-brand-dark font-black" : "text-zinc-400 hover:text-white"}`}
          >
            <LayoutDashboard
              className={`w-5 h-5 ${activeTab === "dashboard" ? "text-brand-dark" : "group-hover:text-brand-primary"}`}
            />
            <span className="text-[10px] uppercase tracking-widest font-bold">
              Painel Principal
            </span>
          </button>

          <button
            onClick={() => setActiveTab("properties")}
            className={`w-full flex items-center gap-4 p-5 rounded-sm transition-all group ${activeTab === "properties" ? "bg-brand-primary text-brand-dark font-black" : "text-zinc-400 hover:text-white"}`}
          >
            <Building2
              className={`w-5 h-5 ${activeTab === "properties" ? "text-brand-dark" : "group-hover:text-brand-primary"}`}
            />
            <span className="text-[10px] uppercase tracking-widest font-bold">
              Imóveis
            </span>
            <div className="ml-auto bg-white/10 px-2 py-0.5 rounded text-[8px]">
              {properties.length}
            </div>
          </button>

          <button
            onClick={() => setActiveTab("projects")}
            className={`w-full flex items-center gap-4 p-5 rounded-sm transition-all group ${activeTab === "projects" ? "bg-brand-primary text-brand-dark font-black" : "text-zinc-400 hover:text-white"}`}
          >
            <Construction
              className={`w-5 h-5 ${activeTab === "projects" ? "text-brand-dark" : "group-hover:text-brand-primary"}`}
            />
            <span className="text-[10px] uppercase tracking-widest font-bold">
              Projectos
            </span>
            <div className="ml-auto bg-white/10 px-2 py-0.5 rounded text-[8px]">
              {projects.length}
            </div>
          </button>

          <button
            onClick={() => setActiveTab("requests")}
            className={`w-full flex items-center gap-4 p-5 rounded-sm transition-all group ${activeTab === "requests" ? "bg-brand-primary text-brand-dark font-black" : "text-zinc-400 hover:text-white"}`}
          >
            <MessageSquare
              className={`w-5 h-5 ${activeTab === "requests" ? "text-brand-dark" : "group-hover:text-brand-primary"}`}
            />
            <span className="text-[10px] uppercase tracking-widest font-bold">
              Solicitações
            </span>
            <div className="ml-auto bg-white/10 px-2 py-0.5 rounded text-[8px]">
              {requests.length}
            </div>
          </button>

          <button
            onClick={() => setActiveTab("settings")}
            className={`w-full flex items-center gap-4 p-5 rounded-sm transition-all group ${activeTab === "settings" ? "bg-brand-primary text-brand-dark font-black" : "text-zinc-400 hover:text-white"}`}
          >
            <Settings
              className={`w-5 h-5 ${activeTab === "settings" ? "text-brand-dark" : "group-hover:text-brand-primary"}`}
            />
            <span className="text-[10px] uppercase tracking-widest font-bold">
              Configurações
            </span>
          </button>
        </nav>

        <div className="mt-auto pt-10 border-t border-white/5 space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-brand-primary/20">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-zinc-300">
                  <User className="w-6 h-6" />
                </div>
              )}
            </div>
            <div className="flex flex-col">
              <span className="text-[9px] font-black uppercase text-white truncate max-w-[150px]">
                {user.displayName}
              </span>
              <span className="text-[8px] font-mono text-zinc-500 truncate max-w-[150px]">
                {user.email}
              </span>
            </div>
          </div>
          {onBackToSite && (
            <button
              onClick={onBackToSite}
              className="w-full flex items-center gap-4 p-4 text-xs font-black uppercase tracking-widest text-zinc-500 hover:text-white transition-colors"
            >
              ← Voltar ao Site
            </button>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-4 p-4 text-xs font-black uppercase tracking-widest text-zinc-500 hover:text-red-400 transition-colors"
          >
            <LogOut className="w-4 h-4" /> Sair da Sessão
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-h-screen relative">
        <header className="bg-white border-b border-zinc-200 px-6 md:px-16 py-8 md:py-10 flex flex-col md:flex-row items-center justify-between sticky top-0 z-40 gap-6">
          <div className="flex items-center gap-4 w-full md:w-auto">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-3 bg-brand-dark text-white rounded-sm h-11 w-11 flex items-center justify-center"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex flex-col">
              <h1 className="font-display text-2xl md:text-4xl font-black text-brand-dark uppercase tracking-tighter leading-none">
                {activeTab === "dashboard"
                  ? "Painel de Métricas"
                  : activeTab === "properties"
                    ? "Gerir Ativos"
                    : activeTab === "projects"
                      ? "Portfolio de Projectos"
                      : activeTab === "requests"
                        ? "Controlo de Leads"
                        : "Armazenamento & Vídeo"}
              </h1>
              <span className="text-[9px] font-mono text-zinc-400 uppercase tracking-widest mt-2">
                Sistema de Gestão Imobiliária v2.0
              </span>
            </div>
          </div>

          <div className="flex items-center gap-6 w-full md:w-auto">
            {(activeTab === "properties" || activeTab === "projects") && (
              <div className="relative group flex-1 md:flex-none">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 group-focus-within:text-brand-primary transition-colors" />
                <input
                  type="text"
                  placeholder="Pesquisar..."
                  value={adminSearchQuery}
                  onChange={(e) => setAdminSearchQuery(e.target.value)}
                  className="bg-zinc-50 border border-zinc-200 py-3 pl-12 pr-4 rounded-sm text-[10px] font-black uppercase tracking-widest focus:border-brand-primary outline-none transition-all w-full md:w-64"
                />
              </div>
            )}

            {activeTab === "properties" && (
            <button
              onClick={() => {
                resetForm();
                setEditingProperty(null);
                setIsPropertyModalOpen(true);
              }}
              className="w-full md:w-auto bg-brand-dark text-white px-8 py-5 rounded-sm font-black uppercase tracking-[0.2em] text-[10px] hover:bg-brand-primary transition-all shadow-xl flex items-center justify-center gap-3 group"
            >
              <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />{" "}
              Novo Ativo
            </button>
          )}

          {activeTab === "projects" && (
            <button
              onClick={() => {
                resetProjectForm();
                setEditingProject(null);
                setIsProjectModalOpen(true);
              }}
              className="w-full md:w-auto bg-brand-dark text-white px-8 py-5 rounded-sm font-black uppercase tracking-[0.2em] text-[10px] hover:bg-brand-primary transition-all shadow-xl flex items-center justify-center gap-3 group"
            >
              <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />{" "}
              Novo Projecto
            </button>
          )}
        </div>
      </header>

        <div className="p-6 md:p-16">
          <AnimatePresence mode="wait">
            {activeTab === "dashboard" ? (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-12"
              >
                {/* Resumo Métrico em Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-white p-6 rounded-sm shadow-sm border border-zinc-200">
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider font-extrabold">
                        Total de Ativos
                      </span>
                      <Building2 className="w-5 h-5 text-brand-primary" />
                    </div>
                    <div className="text-3xl font-display font-black text-brand-dark">
                      {properties.length}
                    </div>
                    <div className="text-[10px] text-zinc-400 mt-1 font-mono uppercase">
                      registados no portal
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-sm shadow-sm border border-zinc-200">
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider font-extrabold">
                        Visualizações Totais
                      </span>
                      <Eye className="w-5 h-5 text-brand-primary" />
                    </div>
                    <div className="text-3xl font-display font-black text-brand-dark">
                      {properties.reduce((sum, p) => sum + (p.views || 0), 0)}
                    </div>
                    <div className="text-[10px] text-zinc-400 mt-1 font-mono uppercase">
                      cliques acumulados
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-sm shadow-sm border border-zinc-200">
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider font-extrabold">
                        Lead Pipeline
                      </span>
                      <MessageSquare className="w-5 h-5 text-brand-primary" />
                    </div>
                    <div className="text-3xl font-display font-black text-brand-dark">
                      {requests.filter((r) => r.status === "pending").length}
                    </div>
                    <div className="text-[10px] text-zinc-400 mt-1 font-mono uppercase">
                      solicitações pendentes
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-sm shadow-sm border border-zinc-200">
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider font-extrabold">
                        Portefólio Total
                      </span>
                      <Euro className="w-5 h-5 text-brand-primary" />
                    </div>
                    <div className="text-3xl font-display font-black text-brand-dark truncate">
                      {new Intl.NumberFormat("pt-PT", {
                        style: "currency",
                        currency: "EUR",
                        maximumFractionDigits: 0,
                      }).format(
                        properties.reduce(
                          (sum, p) => sum + (p.priceRaw || 0),
                          0,
                        ),
                      )}
                    </div>
                    <div className="text-[10px] text-zinc-400 mt-1 font-mono uppercase">
                      capital em comercialização
                    </div>
                  </div>
                </div>

                {/* Seção Gráfica com 6 Visualizações Reais */}
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
                  {/* Gráfico 1: Cliques por Imóvel (Cliques de Ativos IA) */}
                  <div className="bg-white p-6 rounded-sm border border-zinc-200 shadow-sm flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-display text-sm font-black text-brand-dark uppercase tracking-wider">
                        Cliques por Imóvel (Top 4)
                      </h4>
                      <TrendingUp className="w-4 h-4 text-brand-primary" />
                    </div>
                    <div className="h-64 mt-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={(() => {
                            const data = properties
                              .map((p) => ({
                                name:
                                  p.title.length > 15
                                    ? p.title.substring(0, 15) + "..."
                                    : p.title,
                                Cliques: p.views || 0,
                              }))
                              .sort((a, b) => b.Cliques - a.Cliques)
                              .slice(0, 4);
                            return data.length > 0
                              ? data
                              : [{ name: "Sem dados", Cliques: 0 }];
                          })()}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="#f3f4f6"
                          />
                          <XAxis
                            dataKey="name"
                            tick={{ fontSize: 9, fill: "#9ca3af" }}
                          />
                          <YAxis
                            tick={{ fontSize: 9, fill: "#9ca3af" }}
                            allowDecimals={false}
                          />
                          <Tooltip
                            contentStyle={{
                              fontSize: 11,
                              background: "#1d2d4d",
                              border: "none",
                              borderRadius: 4,
                              color: "#fff",
                            }}
                          />
                          <Bar
                            dataKey="Cliques"
                            fill="#00aeef"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Gráfico 2: Mix de Tipologias (Categorização de Ativos) */}
                  <div className="bg-white p-6 rounded-sm border border-zinc-200 shadow-sm flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-display text-sm font-black text-brand-dark uppercase tracking-wider">
                        Mix de Tipologias
                      </h4>
                      <Layers2 className="w-4 h-4 text-brand-primary" />
                    </div>
                    <div className="h-64 mt-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={(() => {
                              const typeCounts: { [key: string]: number } = {};
                              properties.forEach((p) => {
                                const t = p.type || "Outro";
                                typeCounts[t] = (typeCounts[t] || 0) + 1;
                              });
                              const data = Object.keys(typeCounts).map(
                                (key) => ({
                                  name: key,
                                  value: typeCounts[key],
                                }),
                              );
                              return data.length > 0
                                ? data
                                : [{ name: "Sem dados", value: 1 }];
                            })()}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={80}
                            paddingAngle={4}
                            dataKey="value"
                          >
                            {[
                              "#00aeef",
                              "#1d2d4d",
                              "#3b82f6",
                              "#10b981",
                              "#f59e0b",
                              "#ef4444",
                            ].map((color, i) => (
                              <Cell key={`cell-${i}`} fill={color} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              fontSize: 11,
                              background: "#1d2d4d",
                              color: "#fff",
                              border: "none",
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: 9 }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Gráfico 3: Estado de Disponibilidade de Imóveis (Vendido, etc.) */}
                  <div className="bg-white p-6 rounded-sm border border-zinc-200 shadow-sm flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-display text-sm font-black text-brand-dark uppercase tracking-wider">
                        Disponibilidade do Portefólio
                      </h4>
                      <Percent className="w-4 h-4 text-brand-primary" />
                    </div>
                    <div className="h-64 mt-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={(() => {
                              const statusCounts: { [key: string]: number } =
                                {};
                              properties.forEach((p) => {
                                const s = p.status || "Disponível";
                                statusCounts[s] = (statusCounts[s] || 0) + 1;
                              });
                              const data = Object.keys(statusCounts).map(
                                (key) => ({
                                  name: key,
                                  value: statusCounts[key],
                                }),
                              );
                              return data.length > 0
                                ? data
                                : [{ name: "Sem dados", value: 1 }];
                            })()}
                            cx="50%"
                            cy="50%"
                            outerRadius={80}
                            labelLine={false}
                            label={({ name, percent }) =>
                              `${name}: ${(percent * 100).toFixed(0)}%`
                            }
                            dataKey="value"
                          >
                            {["#10b981", "#ef4444", "#f59e0b", "#3b82f6"].map(
                              (color, i) => (
                                <Cell key={`cell-${i}`} fill={color} />
                              ),
                            )}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              fontSize: 11,
                              background: "#1d2d4d",
                              color: "#fff",
                              border: "none",
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Gráfico 4: Investimento Médio por Tipo */}
                  <div className="bg-white p-6 rounded-sm border border-zinc-200 shadow-sm flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-display text-sm font-black text-brand-dark uppercase tracking-wider">
                        Investimento Médio por Tipo (€)
                      </h4>
                      <Euro className="w-4 h-4 text-brand-primary" />
                    </div>
                    <div className="h-64 mt-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={(() => {
                            const typeMap: {
                              [key: string]: { total: number; count: number };
                            } = {};
                            properties.forEach((p) => {
                              const t = p.type || "Outro";
                              if (!typeMap[t])
                                typeMap[t] = { total: 0, count: 0 };
                              typeMap[t].total += p.priceRaw || 0;
                              typeMap[t].count += 1;
                            });
                            const data = Object.keys(typeMap).map((key) => ({
                              name: key,
                              PrecoMedio: Math.round(
                                typeMap[key].total / typeMap[key].count,
                              ),
                            }));
                            return data.length > 0
                              ? data
                              : [{ name: "Sem dados", PrecoMedio: 0 }];
                          })()}
                          layout="vertical"
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            horizontal={false}
                            stroke="#f3f4f6"
                          />
                          <XAxis
                            type="number"
                            tick={{ fontSize: 9, fill: "#9ca3af" }}
                          />
                          <YAxis
                            dataKey="name"
                            type="category"
                            tick={{ fontSize: 9, fill: "#9ca3af" }}
                            width={80}
                          />
                          <Tooltip
                            formatter={(value) => `${value} €`}
                            contentStyle={{
                              fontSize: 11,
                              background: "#1d2d4d",
                              color: "#fff",
                              border: "none",
                            }}
                          />
                          <Bar
                            dataKey="PrecoMedio"
                            fill="#1d2d4d"
                            radius={[0, 4, 4, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Gráfico 5: Estado das Leads / Solicitações Recentes */}
                  <div className="bg-white p-6 rounded-sm border border-zinc-200 shadow-sm flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-display text-sm font-black text-brand-dark uppercase tracking-wider">
                        Estado de Solicitações
                      </h4>
                      <MessageSquare className="w-4 h-4 text-brand-primary" />
                    </div>
                    <div className="h-64 mt-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={(() => {
                            const counts = {
                              pending: 0,
                              contacted: 0,
                              closed: 0,
                            };
                            requests.forEach((r) => {
                              if (r.status === "pending") counts.pending++;
                              else if (r.status === "contacted")
                                counts.contacted++;
                              else counts.closed++;
                            });
                            return [
                              { name: "Pendente", Quantidade: counts.pending },
                              {
                                name: "Contactado",
                                Quantidade: counts.contacted,
                              },
                              { name: "Arquivado", Quantidade: counts.closed },
                            ];
                          })()}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="#f3f4f6"
                          />
                          <XAxis
                            dataKey="name"
                            tick={{ fontSize: 9, fill: "#9ca3af" }}
                          />
                          <YAxis
                            tick={{ fontSize: 9, fill: "#9ca3af" }}
                            allowDecimals={false}
                          />
                          <Tooltip
                            contentStyle={{
                              fontSize: 11,
                              background: "#1d2d4d",
                              color: "#fff",
                              border: "none",
                            }}
                          />
                          <Bar
                            dataKey="Quantidade"
                            fill="#3b82f6"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Gráfico 6: Distribuição por Localidades */}
                  <div className="bg-white p-6 rounded-sm border border-zinc-200 shadow-sm flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-display text-sm font-black text-brand-dark uppercase tracking-wider">
                        Imóveis por Localização (Top 5)
                      </h4>
                      <MapPin className="w-4 h-4 text-brand-primary" />
                    </div>
                    <div className="h-64 mt-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={(() => {
                            const locCounts: { [key: string]: number } = {};
                            properties.forEach((p) => {
                              const city = p.location
                                ? p.location.split(",")[0].trim()
                                : "Outro";
                              locCounts[city] = (locCounts[city] || 0) + 1;
                            });
                            const data = Object.keys(locCounts)
                              .map((key) => ({
                                name: key,
                                Quantidade: locCounts[key],
                              }))
                              .sort((a, b) => b.Quantidade - a.Quantidade)
                              .slice(0, 5);
                            return data.length > 0
                              ? data
                              : [{ name: "Sem dados", Quantidade: 0 }];
                          })()}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="#f3f4f6"
                          />
                          <XAxis
                            dataKey="name"
                            tick={{ fontSize: 9, fill: "#9ca3af" }}
                          />
                          <YAxis
                            tick={{ fontSize: 9, fill: "#9ca3af" }}
                            allowDecimals={false}
                          />
                          <Tooltip
                            contentStyle={{
                              fontSize: 11,
                              background: "#1d2d4d",
                              color: "#fff",
                              border: "none",
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="Quantidade"
                            stroke="#00aeef"
                            fill="#00aeef"
                            fillOpacity={0.1}
                            strokeWidth={2}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : activeTab === "properties" ? (
              <motion.div
                key="properties"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="grid gap-8"
              >
                {/* Properties Table/List */}
                {filteredProperties.length > 0 ? (
                  filteredProperties.map((prop) => (
                    <div
                      key={prop.id}
                      className="bg-white p-8 rounded-sm shadow-sm border border-zinc-200 flex items-center gap-10 group hover:shadow-xl hover:border-brand-primary transition-all"
                    >
                      <div className="w-32 h-32 rounded-sm overflow-hidden flex-shrink-0 bg-zinc-100 relative">
                        {prop.images && prop.images[0] ? (
                          <img
                            src={prop.images[0]}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-zinc-300">
                            <ImageIcon className="w-8 h-8" />
                          </div>
                        )}
                        <div className="absolute top-2 left-2 bg-brand-dark text-white text-[7px] font-black px-2 py-1 uppercase">
                          {prop.type}
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3 className="font-display text-3xl font-black text-brand-dark uppercase tracking-tighter truncate group-hover:text-brand-primary transition-colors">
                          {prop.title}
                        </h3>
                        <div className="flex items-center gap-6 mt-4">
                          <div className="flex items-center gap-2 text-zinc-400 font-mono text-[9px] uppercase tracking-widest font-black">
                            <MapPin className="w-3.5 h-3.5 text-brand-primary" />{" "}
                            {prop.location}
                          </div>
                          <div className="w-px h-3 bg-zinc-200" />
                          <div className="text-xl font-display font-black text-brand-dark">
                            {prop.price}
                          </div>
                          <div className="w-px h-3 bg-zinc-200" />
                          <span
                            className={`text-[8.5px] font-mono font-black uppercase tracking-[0.15em] px-3 py-1 rounded-sm ${
                              prop.status === "Vendido"
                                ? "bg-red-500 text-white"
                                : prop.status === "Em Negociação"
                                  ? "bg-amber-500 text-white"
                                  : prop.status === "Reservado"
                                    ? "bg-blue-600 text-white"
                                    : "bg-emerald-500 text-white"
                            }`}
                          >
                            {prop.status || "Disponível"}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <button
                          onClick={() => openEdit(prop)}
                          className="p-5 bg-zinc-100 text-brand-dark hover:bg-brand-primary transition-all rounded-sm shadow-sm"
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => deleteProperty(prop)}
                          className="p-5 bg-zinc-100 text-zinc-400 hover:bg-red-500 hover:text-white transition-all rounded-sm shadow-sm"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-32 text-center border-4 border-dashed border-zinc-200 bg-white/50">
                    <Search className="w-16 h-16 text-zinc-200 mx-auto mb-6" />
                    <p className="text-zinc-400 font-black uppercase tracking-widest text-xs">
                      Nenhum imóvel corresponde à sua pesquisa.
                    </p>
                  </div>
                )}
              </motion.div>
            ) : activeTab === "projects" ? (
              <motion.div
                key="projects"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
              >
                {filteredProjects.map((proj) => (
                  <div
                    key={proj.id}
                    className="bg-white rounded-sm shadow-sm border border-zinc-200 overflow-hidden group hover:shadow-xl hover:border-brand-primary transition-all flex flex-col"
                  >
                    <div className="aspect-video bg-zinc-100 relative">
                      {proj.images && proj.images[0] ? (
                        <img
                          src={proj.images[0]}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-300">
                          <ImageIcon className="w-8 h-8" />
                        </div>
                      )}
                    </div>

                    <div className="p-8 flex-1 flex flex-col">
                      <h3 className="font-display text-2xl font-black text-brand-dark uppercase tracking-tighter mb-4 group-hover:text-brand-primary transition-colors">
                        {proj.title}
                      </h3>
                      {proj.description && (
                        <p className="text-zinc-500 text-sm mb-6 line-clamp-3 leading-relaxed">
                          {proj.description}
                        </p>
                      )}
                      <div className="mt-auto pt-6 border-t border-zinc-100 flex items-center justify-between">
                        <span className="text-[8px] font-mono text-zinc-400 uppercase tracking-widest">
                          {proj.images?.length || 0} Fotos
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openEditProject(proj)}
                            className="p-3 bg-zinc-100 text-zinc-400 hover:bg-brand-primary hover:text-brand-dark transition-all rounded-sm"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteProject(proj)}
                            className="p-3 bg-zinc-100 text-zinc-400 hover:bg-red-500 hover:text-white transition-all rounded-sm"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {projects.length === 0 && (
                  <div className="col-span-full py-32 text-center border-4 border-dashed border-zinc-200 bg-white/50">
                    <Construction className="w-16 h-16 text-zinc-200 mx-auto mb-6" />
                    <p className="text-zinc-400 font-black uppercase tracking-widest text-xs">
                      Nenhum projecto registado no portefólio.
                    </p>
                  </div>
                )}
              </motion.div>
            ) : activeTab === "requests" ? (
              <motion.div
                key="requests"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="grid gap-8"
              >
                {requests.map((req) => (
                  <div
                    key={req.id}
                    className={`bg-white p-10 rounded-sm shadow-sm border-l-8 transition-all ${req.status === "pending" ? "border-brand-primary" : req.status === "contacted" ? "border-brand-dark" : "border-zinc-300 opacity-60"}`}
                  >
                    <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-8">
                      <div className="flex-1">
                        <div className="flex items-center gap-4 mb-4">
                          <span
                            className={`text-[8px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-sm ${req.status === "pending" ? "bg-brand-primary text-brand-dark" : req.status === "contacted" ? "bg-brand-dark text-white" : "bg-zinc-200 text-zinc-500"}`}
                          >
                            Status:{" "}
                            {req.status === "pending"
                              ? "Pendente"
                              : req.status === "contacted"
                                ? "Contactado"
                                : "Arquivado"}
                          </span>
                          <span className="text-[9px] font-mono text-zinc-400 uppercase tracking-widest">
                            Recebido em:{" "}
                            {req.createdAt instanceof Timestamp
                              ? req.createdAt.toDate().toLocaleString("pt-PT")
                              : "Recente"}
                          </span>
                        </div>

                        <h3 className="font-display text-4xl font-black text-brand-dark uppercase tracking-tighter mb-8 leading-none">
                          Lead: {req.userName}
                        </h3>

                        <div className="flex flex-col lg:flex-row lg:items-center flex-wrap gap-8 mb-8 border-b border-zinc-100 pb-8">
                          <div className="flex items-center gap-4 min-w-[240px] max-w-full">
                            <div className="w-12 h-12 bg-[#0a1e36]/5 rounded-sm flex items-center justify-center text-brand-primary shrink-0">
                              <Mail className="w-5 h-5" />
                            </div>
                            <div className="flex flex-col overflow-hidden">
                              <span className="text-[8px] font-mono font-black text-zinc-400 uppercase tracking-wider block">Email</span>
                              <a 
                                href={`mailto:${req.userEmail}`} 
                                className="text-xs font-black text-brand-dark hover:text-brand-primary hover:underline transition-colors select-all break-all"
                                title="Clique para enviar email"
                              >
                                {req.userEmail}
                              </a>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-4 min-w-[160px]">
                            <div className="w-12 h-12 bg-[#0a1e36]/5 rounded-sm flex items-center justify-center text-brand-primary shrink-0">
                              <Phone className="w-5 h-5" />
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[8px] font-mono font-black text-zinc-400 uppercase tracking-wider block">Telefone</span>
                              <a 
                                href={`tel:${req.userPhone}`} 
                                className="text-xs font-black text-brand-dark hover:text-brand-primary hover:underline transition-colors select-all"
                                title="Clique para ligar"
                              >
                                {req.userPhone}
                              </a>
                            </div>
                          </div>

                          <div className="flex items-center gap-4 min-w-[240px] flex-1">
                            <div className="w-12 h-12 bg-[#0a1e36]/5 rounded-sm flex items-center justify-center text-brand-primary shrink-0">
                              <Building2 className="w-5 h-5" />
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[8px] font-mono font-black text-zinc-400 uppercase tracking-wider block">Assunto / Tipo Pedido</span>
                              <span className="text-xs font-black text-zinc-700 font-mono">
                                {req.propertyTitle}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="bg-zinc-50 p-6 rounded-sm border border-zinc-200">
                          <p className="text-brand-muted text-sm leading-relaxed italic">
                            "{req.message || "Sem mensagem adicional."}"
                          </p>
                        </div>

                        {req.attachedUrls && req.attachedUrls.length > 0 && (
                          <div className="mt-8 bg-zinc-50/50 p-6 border border-dashed border-zinc-200 rounded-sm">
                            <span className="text-[9px] font-mono font-black text-zinc-400 uppercase tracking-widest block mb-4">
                              Documentos / Anexos Recrutamento / Obra ({req.attachedUrls.length})
                            </span>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                              {req.attachedUrls.map((url, idx) => {
                                const isBase64 = url.startsWith("data:");
                                const fileName = isBase64 
                                  ? `Ficheiro_Local_${idx + 1}` 
                                  : url.substring(url.lastIndexOf("/") + 1) || `Documento_${idx + 1}`;
                                const isImage = url.startsWith("data:image/") || 
                                  /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(url.toLowerCase());

                                return (
                                  <div
                                    key={idx}
                                    className="flex flex-col bg-white border border-zinc-200 rounded-sm p-4 hover:shadow-md transition-all gap-4 w-full"
                                  >
                                    <div className="flex items-start justify-between gap-2 overflow-hidden">
                                      <div className="flex items-center gap-2 truncate">
                                        <FileText className="w-5 h-5 text-brand-primary shrink-0" />
                                        <div className="flex flex-col truncate">
                                          <span className="text-xs font-black text-brand-dark truncate" title={fileName}>
                                            {fileName}
                                          </span>
                                          <span className="text-[8px] font-mono text-zinc-400 uppercase tracking-wider">
                                            {isBase64 ? "Anexo na Base de Dados" : "Anexo no Servidor"}
                                          </span>
                                        </div>
                                      </div>
                                    </div>

                                    {isImage && (
                                      <div 
                                        className="relative w-full h-36 bg-zinc-50 rounded-sm overflow-hidden cursor-pointer group border border-zinc-200/60"
                                        onClick={() => setPreviewImageUrl(url)}
                                        title="Clique para ver imagem original"
                                      >
                                        <img 
                                          src={url} 
                                          alt={fileName} 
                                          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300" 
                                          referrerPolicy="no-referrer"
                                        />
                                        <div className="absolute inset-0 bg-brand-dark/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                          <span className="bg-brand-dark text-white text-[9px] font-mono font-black uppercase tracking-widest px-3 py-2 rounded-sm shadow-lg flex items-center gap-2">
                                            <Search className="w-3.5 h-3.5 text-brand-primary" />
                                            <span>Ampliar Imagem</span>
                                          </span>
                                        </div>
                                      </div>
                                    )}

                                    <div className="grid grid-cols-2 gap-2 mt-auto">
                                      {isBase64 ? (
                                        <button
                                          type="button"
                                          onClick={() => setPreviewImageUrl(url)}
                                          className="bg-brand-dark hover:bg-brand-primary text-white hover:text-brand-dark py-2 px-3 rounded-sm text-[9px] font-black uppercase tracking-wider transition-colors text-center font-sans"
                                        >
                                          Ver Anexo
                                        </button>
                                      ) : (
                                        <a
                                          href={url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="bg-brand-dark hover:bg-brand-primary text-white hover:text-brand-dark py-2 px-3 rounded-sm text-[9px] font-black uppercase tracking-wider transition-colors text-center font-sans flex items-center justify-center gap-1"
                                        >
                                          <span>Abrir</span>
                                          <ExternalLink className="w-3 h-3" />
                                        </a>
                                      )}

                                      <button
                                        type="button"
                                        onClick={() => handleCopyAttachmentUrl(url, `${req.id}-${idx}`)}
                                        className="bg-zinc-100 hover:bg-zinc-200 text-zinc-700 py-2 px-3 rounded-sm text-[9px] font-black uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 font-sans"
                                        title="Copiar link ou dados do arquivo para copiar no seu browser"
                                      >
                                        {copiedAttachmentId === `${req.id}-${idx}` ? (
                                          <>
                                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                                            <span className="text-emerald-600">Copiado!</span>
                                          </>
                                        ) : (
                                          <>
                                            <Copy className="w-3.5 h-3.5" />
                                            <span>Copiar Link</span>
                                          </>
                                        )}
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex lg:flex-col gap-4 min-w-[200px] shrink-0 justify-end">
                        <button
                          onClick={() =>
                            updateRequestStatus(req.id, "contacted")
                          }
                          className="bg-brand-dark text-white px-8 py-4 rounded-sm font-black uppercase text-[9px] tracking-widest hover:bg-brand-primary transition-all shadow-xl"
                        >
                          Marcar Contactado
                        </button>
                        <button
                          onClick={() => updateRequestStatus(req.id, "closed")}
                          className="bg-zinc-100 text-zinc-400 px-8 py-4 rounded-sm font-black uppercase text-[9px] tracking-widest hover:bg-zinc-200 transition-all"
                        >
                          Arquivar
                        </button>
                        <button
                          onClick={() => deleteRequest(req)}
                          className="border border-red-200 hover:border-red-600 text-red-500 hover:text-white hover:bg-red-600 px-8 py-4 rounded-sm font-black uppercase text-[9px] tracking-widest transition-all inline-flex items-center justify-center gap-2"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Eliminar Pedido
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {requests.length === 0 && (
                  <div className="py-32 text-center bg-white border-2 border-zinc-100">
                    <MessageSquare className="w-16 h-16 text-zinc-100 mx-auto mb-6" />
                    <p className="text-zinc-400 font-black uppercase tracking-widest text-xs">
                      Sem novas solicitações técnicas no pipeline.
                    </p>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="settings"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-12 max-w-6xl mx-auto"
              >
                {/* Intro Card */}
                <div className="bg-brand-dark text-white p-10 rounded-sm shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 right-0 opacity-10 translate-x-10 -translate-y-10">
                    <Globe className="w-80 h-80 text-brand-primary" />
                  </div>
                  <span className="text-[8px] font-mono tracking-widest text-brand-primary uppercase font-black px-2 py-1 bg-white/10 rounded-sm">
                    Gestão Fora do Ecossistema Firebase
                  </span>
                  <h2 className="font-display text-4xl font-black uppercase tracking-tighter mt-4 max-w-3xl">
                    Armazenamento Autónomo Hostinger & Configurações de Vídeo
                  </h2>
                  <p className="text-zinc-400 text-xs mt-4 leading-relaxed max-w-2xl">
                    Configure as credenciais da sua hospedagem Hostinger para armazenar de modo ilimitado e direto todas as imagens de imóveis, galerias de projetos e ficheiros de vídeo. Evite restrições de tamanho na base de dados Firebase Firestore e mantenha a autenticação intacta.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                  {/* Grid 1: Database and Auth settings */}
                  <div className="bg-white p-10 rounded-sm shadow-sm border border-zinc-200 flex flex-col gap-8">
                    <div className="flex items-center gap-4 border-b border-zinc-100 pb-6">
                      <div className="w-10 h-10 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-dark">
                        <Database className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-display text-xl font-black uppercase text-brand-dark tracking-tight">
                          Parâmetros de Ligação Hostinger
                        </h3>
                        <p className="text-[9px] font-mono text-zinc-400 uppercase tracking-widest mt-1">
                          Defina a rota da sua API PHP
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-6">
                      <div className="flex flex-col gap-2">
                        <label className="text-[9px] font-mono font-black text-brand-dark uppercase tracking-widest">
                          URL do Endpoint PHP de Upload
                        </label>
                        <input
                          type="url"
                          value={hostingerUploadUrl}
                          onChange={(e) => setHostingerUploadUrl(e.target.value)}
                          placeholder="Ex: https://objetivosimilar.pt/upload.php"
                          className="bg-zinc-50 border border-zinc-200 p-4 rounded-sm focus:border-brand-primary outline-none font-mono text-xs text-brand-dark cursor-pointer"
                        />
                        <div className="flex flex-col gap-1">
                          <span className="text-[8px] text-zinc-400 font-medium">Este script processará os pedidos REST `POST` multipart/form-data.</span>
                          <span className="text-[8.5px] text-emerald-600 font-bold flex items-center gap-1">
                            👉 Sugestão para o seu site: <code className="bg-emerald-50 px-1 py-0.5 rounded font-mono select-all select-text cursor-pointer" onClick={() => setHostingerUploadUrl("https://objetivosimilar.pt/upload.php")}>https://objetivosimilar.pt/upload.php</code>
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        <label className="text-[9px] font-mono font-black text-brand-dark uppercase tracking-widest">
                          Token Secreto de Upload (X-Auth-Token)
                        </label>
                        <input
                          type="password"
                          value={hostingerSecretToken}
                          onChange={(e) => setHostingerSecretToken(e.target.value)}
                          placeholder="Token / Chave de Segurança"
                          className="bg-zinc-50 border border-zinc-200 p-4 rounded-sm focus:border-brand-primary outline-none font-mono text-xs text-brand-dark cursor-pointer"
                        />
                        <span className="text-[8px] text-zinc-400 font-medium">Chave para proteger o script de uploads e evitar uploads não autorizados.</span>
                      </div>

                      <div className="flex items-center justify-between bg-zinc-50 p-6 rounded-sm border border-zinc-200 mt-2">
                        <div className="flex flex-col">
                          <span className="text-[10px] font-black uppercase tracking-wider text-brand-dark">Ativar Integrador Hostinger</span>
                          <span className="text-[8px] text-zinc-400 mt-1">Gere imagens diretamente no site externo</span>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={useHostingerUpload}
                            onChange={(e) => setUseHostingerUpload(e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-zinc-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-primary"></div>
                        </label>
                      </div>

                      <button
                        onClick={handleSaveHostingerConfig}
                        disabled={isSavingHostinger}
                        className="w-full bg-brand-dark hover:bg-brand-primary text-white hover:text-brand-dark transition-colors py-4 rounded-sm text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-3 mt-4"
                      >
                        {isSavingHostinger ? "A Gravar..." : "Guardar nas Configurações da Nuvem"}
                      </button>
                    </div>
                  </div>

                  {/* Grid 2: PHP Script code and manual */}
                  <div className="bg-white p-10 rounded-sm shadow-sm border border-zinc-200 flex flex-col gap-6">
                    <div className="flex items-center gap-4 border-b border-zinc-100 pb-6">
                      <div className="w-10 h-10 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-dark">
                        <UploadCloud className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-display text-xl font-black uppercase text-brand-dark tracking-tight">
                          Script PHP de Destino
                        </h3>
                        <p className="text-[9px] font-mono text-zinc-400 uppercase tracking-widest mt-1">
                          Coloque este ficheiro no Hostinger
                        </p>
                      </div>
                    </div>

                    <p className="text-zinc-500 text-xs leading-relaxed">
                      Crie um arquivo chamado <code className="bg-zinc-100 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-brand-dark">upload.php</code> na sua hospedagem Hostinger dentro do diretório público e cole o código abaixo. Substitua <code className="bg-zinc-100 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-brand-dark">SUA_CHAVE_SECRETA</code> com o token definido ao lado.
                    </p>

                    <div className="relative mt-2">
                      <pre className="bg-zinc-950 text-zinc-300 p-5 rounded-sm font-mono text-[8.5px] overflow-x-auto max-h-60 leading-relaxed scrollbar-thin">
{`<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, X-Auth-Token");

define("SECRET_KEY", "${hostingerSecretToken || 'SUA_CHAVE_SECRETA'}");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    exit(0);
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["success" => false, "error" => "Método não permitido"]);
    exit;
}

$headers = getallheaders();
$authToken = isset($headers["X-Auth-Token"]) ? $headers["X-Auth-Token"] : (isset($_POST["token"]) ? $_POST["token"] : "");

if (empty($authToken) || $authToken !== SECRET_KEY) {
    http_response_code(401);
    echo json_encode(["success" => false, "error" => "Não autorizado"]);
    exit;
}

$action = isset($_POST["action"]) ? $_POST["action"] : "upload";

if ($action === "delete") {
    $fileUrl = isset($_POST["fileUrl"]) ? $_POST["fileUrl"] : "";
    if (empty($fileUrl)) {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "URL não fornecido"]);
        exit;
    }
    
    $fileName = basename(parse_url($fileUrl, PHP_URL_PATH));
    $filePath = __DIR__ . "/uploads/" . $fileName;
    
    if (file_exists($filePath)) {
        unlink($filePath);
        echo json_encode(["success" => true, "message" => "Ficheiro eliminado"]);
    } else {
        echo json_encode(["success" => false, "error" => "Ficheiro não encontrado"]);
    }
    exit;
}

if (!isset($_FILES["file"])) {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Nenhum ficheiro fornecido"]);
    exit;
}

$file = $_FILES["file"];
$uploadDir = __DIR__ . "/uploads/";

if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

$allowedExtensions = ["jpg", "jpeg", "png", "gif", "webp", "mp4", "webm", "mov", "avi"];
$fileExtension = strtolower(pathinfo($file["name"], PATHINFO_EXTENSION));

if (!in_array($fileExtension, $allowedExtensions)) {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Extensão não permitida"]);
    exit;
}

$safeFileName = uniqid() . "." . $fileExtension;
$targetPath = $uploadDir . $safeFileName;

if (move_uploaded_file($file["tmp_name"], $targetPath)) {
    $protocol = isset($_SERVER["HTTPS"]) && $_SERVER["HTTPS"] === "on" ? "https" : "http";
    $host = $_SERVER["HTTP_HOST"];
    $scriptDir = dirname($_SERVER["SCRIPT_NAME"]);
    $scriptDir = $scriptDir === "/" ? "" : $scriptDir;
    
    $fileUrl = $protocol . "://" . $host . $scriptDir . "/uploads/" . $safeFileName;
    echo json_encode(["success" => true, "url" => $fileUrl]);
} else {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "Falha no upload"]);
}
?>`}
                      </pre>
                      <button
                        onClick={() => copyToClipboard(`<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, X-Auth-Token");

define("SECRET_KEY", "${hostingerSecretToken || 'SUA_CHAVE_SECRETA'}");

if (\$_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    exit(0);
}

if (\$_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["success" => false, "error" => "Método não permitido"]);
    exit;
}

\$headers = getallheaders();
\$authToken = isset(\$headers["X-Auth-Token"]) ? \$headers["X-Auth-Token"] : (isset(\$_POST["token"]) ? \$_POST["token"] : "");

if (empty(\$authToken) || \$authToken !== SECRET_KEY) {
    http_response_code(401);
    echo json_encode(["success" => false, "error" => "Não autorizado."]);
    exit;
}

\$action = isset(\$_POST["action"]) ? \$_POST["action"] : "upload";

if (\$action === "delete") {
    \$fileUrl = isset(\$_POST["fileUrl"]) ? \$_POST["fileUrl"] : "";
    if (empty(\$fileUrl)) {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "URL não fornecido"]);
        exit;
    }
    
    \$fileName = basename(parse_url(\$fileUrl, PHP_URL_PATH));
    \$filePath = __DIR__ . "/uploads/" . \$fileName;
    
    if (file_exists(\$filePath)) {
        unlink(\$filePath);
        echo json_encode(["success" => true, "message" => "Ficheiro eliminado"]);
    } else {
        echo json_encode(["success" => false, "error" => "Ficheiro não encontrado"]);
    }
    exit;
}

if (!isset(\$_FILES["file"])) {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Nenhum ficheiro fornecido."]);
    exit;
}

\$file = \$_FILES["file"];
\$uploadDir = __DIR__ . "/uploads/";

if (!is_dir(\$uploadDir)) {
    mkdir(\$uploadDir, 0755, true);
}

\$allowedExtensions = ["jpg", "jpeg", "png", "gif", "webp", "mp4", "webm", "mov", "avi"];
\$fileExtension = strtolower(pathinfo(\$file["name"], PATHINFO_EXTENSION));

if (!in_array(\$fileExtension, \$allowedExtensions)) {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Extensão não permitida."]);
    exit;
}

\$safeFileName = uniqid() . "." . \$fileExtension;
\$targetPath = \$uploadDir . \$safeFileName;

if (move_uploaded_file(\$file["tmp_name"], \$targetPath)) {
    \$protocol = isset(\$_SERVER["HTTPS"]) && \$_SERVER["HTTPS"] === "on" ? "https" : "http";
    \$host = \$_SERVER["HTTP_HOST"];
    \$scriptDir = dirname(\$_SERVER["SCRIPT_NAME"]);
    \$scriptDir = \$scriptDir === "/" ? "" : \$scriptDir;
    
    \$fileUrl = \$protocol . "://" . \$host . \$scriptDir . "/uploads/" . \$safeFileName;
    echo json_encode(["success" => true, "url" => \$fileUrl]);
} else {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "Falha ao gravar arquivo no Hostinger."]);
}
?>`, "script")}
                        className="absolute top-4 right-4 bg-zinc-805 bg-zinc-800 text-white hover:bg-brand-primary hover:text-brand-dark px-3 py-1.5 rounded-sm text-[8px] font-black uppercase tracking-widest flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {copiedScript ? (
                          <>
                            <Check className="w-3 h-3" /> Copiado!
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Copiar Script
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                  {/* Grid 3: Dynamic Landing Video Settings */}
                  <div className="bg-white p-10 rounded-sm shadow-sm border border-zinc-200 flex flex-col gap-6">
                    <div className="flex items-center gap-4 border-b border-zinc-100 pb-6">
                      <div className="w-10 h-10 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-dark">
                        <Video className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-display text-xl font-black uppercase text-brand-dark tracking-tight">
                          Vídeo Principal da Landing Page
                        </h3>
                        <p className="text-[9px] font-mono text-zinc-400 uppercase tracking-widest mt-1">
                          Altere o vídeo exibido no cabeçalho
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-4">
                      <label className="text-[9px] font-mono font-black text-brand-dark uppercase tracking-widest">
                        URL do Ficheiro de Vídeo Ativo (.mp4)
                      </label>
                      <input
                        type="url"
                        value={homeVideoUrl}
                        onChange={(e) => setHomeVideoUrl(e.target.value)}
                        placeholder="Ex: /portofolio/video_pub2.mp4"
                        className="bg-zinc-50 border border-zinc-200 p-4 rounded-sm focus:border-brand-primary outline-none font-sans text-xs text-brand-dark cursor-pointer"
                      />
                      <span className="text-[8px] text-zinc-400 font-medium leading-relaxed">
                        Pode ser um caminho relativo local (ex: <code className="bg-zinc-100 rounded px-1 py-0.5">/portofolio/video_pub2.mp4</code>) ou uma ligação externa absoluta carregada no seu Hostinger.
                      </span>
                    </div>

                    {/* Simple video player preview */}
                    <div className="aspect-video bg-zinc-950 rounded-sm overflow-hidden border border-zinc-200 relative group flex items-center justify-center">
                      <video
                        key={homeVideoUrl}
                        src={homeVideoUrl}
                        controls
                        muted
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <button
                      onClick={handleSaveHomeVideo}
                      disabled={isSavingVideo}
                      className="w-full bg-brand-dark hover:bg-brand-primary text-white hover:text-brand-dark py-4 rounded-sm text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-3 mt-auto cursor-pointer"
                    >
                      {isSavingVideo ? "A Atualizar..." : "Guardar e Ativar Novo Vídeo"}
                    </button>
                  </div>

                  {/* Grid 4: Standalone direct manual uploads tool */}
                  <div className="bg-white p-10 rounded-sm shadow-sm border border-zinc-200 flex flex-col gap-6">
                    <div className="flex items-center gap-4 border-b border-zinc-100 pb-6">
                      <div className="w-10 h-10 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-dark">
                        <UploadCloud className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-display text-xl font-black uppercase text-brand-dark tracking-tight">
                          Painel de Carregamento Direto
                        </h3>
                        <p className="text-[9px] font-mono text-zinc-400 uppercase tracking-widest mt-1">
                          Upload avulso para obter o link do ficheiro
                        </p>
                      </div>
                    </div>

                    <p className="text-zinc-500 text-xs leading-relaxed">
                      Utilize esta ferramenta para carregar rapidamente qualquer ficheiro de imagem ou vídeo diretamente para o Hostinger e obter um link partilhável para incorporar nos seus imóveis, portefólios ou vídeo da página principal.
                    </p>

                    <div className="border-4 border-dashed border-zinc-200 hover:border-brand-primary transition-all p-8 text-center flex flex-col items-center justify-center relative cursor-pointer group bg-zinc-50/50">
                      <input
                        type="file"
                        onChange={handleStandaloneUpload}
                        disabled={isUploadingStandalone}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                      {isUploadingStandalone ? (
                        <div className="flex flex-col items-center justify-center">
                          <div className="w-8 h-8 border-2 border-brand-primary border-t-transparent rounded-full animate-spin mb-3" />
                          <span className="text-[9px] font-mono uppercase text-brand-dark font-black tracking-widest animate-pulse">A Enviar Ficheiro...</span>
                        </div>
                      ) : (
                        <>
                          <UploadCloud className="w-10 h-10 text-zinc-400 group-hover:text-brand-primary transition-colors mb-3" />
                          <span className="text-[10px] font-black uppercase tracking-wider text-brand-dark">Selecione uma Imagem ou Vídeo</span>
                          <span className="text-[8px] text-zinc-400 mt-1">Qualquer arquivo até ao limite contratado do Hostinger</span>
                        </>
                      )}
                    </div>

                    {standaloneUploadedUrl && (
                      <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-sm flex flex-col gap-4">
                        <span className="text-[8.5px] font-mono font-black text-emerald-800 uppercase tracking-widest flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block" /> Ficheiro Carregado!
                        </span>
                        <div className="flex gap-4 items-center bg-white border border-emerald-100 p-3 rounded-sm">
                          <span className="text-[9px] font-mono text-zinc-600 truncate flex-1 leading-5">
                            {standaloneUploadedUrl}
                          </span>
                          <button
                            onClick={() => copyToClipboard(standaloneUploadedUrl, "url")}
                            className="bg-zinc-100 hover:bg-brand-primary text-zinc-600 hover:text-brand-dark p-2.5 rounded-sm transition-colors relative cursor-pointer"
                          >
                            {copiedUrl ? (
                              <Check className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                        <span className="text-[8.5px] text-zinc-400 leading-relaxed">
                          Copie o link acima e utilize-o nos formulários para ilustrar novos imóveis, novos projetos ou para trocar o vídeo do cabeçalho.
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Property Form Modal */}
      <AnimatePresence>
        {isPropertyModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-10 overflow-hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsPropertyModalOpen(false)}
              className="absolute inset-0 bg-brand-dark/95 backdrop-blur-xl"
            />

            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 30 }}
              className="relative bg-white w-full max-w-5xl h-full max-h-[90vh] rounded-sm shadow-3xl flex flex-col overflow-hidden border-t-8 border-brand-primary"
            >
              <div className="p-12 border-b border-zinc-100 flex items-center justify-between">
                <div className="flex flex-col">
                  <h2 className="font-display text-4xl font-black text-brand-dark uppercase tracking-tighter leading-none">
                    {editingProperty ? "Editar Ativo" : "Adicionar Ativo"}
                  </h2>
                  <span className="text-[9px] font-mono text-brand-primary font-black uppercase tracking-widest mt-2 underline">
                    Asset Configuration Layer [WRITE]
                  </span>
                </div>
                <button
                  onClick={() => setIsPropertyModalOpen(false)}
                  className="p-4 bg-zinc-100 text-brand-dark hover:bg-red-500 hover:text-white transition-all rounded-full"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form
                onSubmit={handleSubmit}
                className="flex-1 overflow-y-auto p-12"
              >
                <div className="grid md:grid-cols-2 gap-12">
                  <div className="space-y-10">
                    <div className="flex flex-col gap-4">
                      <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest">
                        Título do Imóvel
                      </label>
                      <input
                        required
                        value={formData.title}
                        onChange={(e) =>
                          setFormData({ ...formData, title: e.target.value })
                        }
                        className="bg-zinc-50 border border-zinc-200 p-5 rounded-sm focus:border-brand-primary outline-none text-brand-dark font-black text-sm uppercase tracking-widest"
                        placeholder="Mansion Contemporânea @ Lisboa"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-8">
                      <div className="flex flex-col gap-4">
                        <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest">
                          Investimento (€)
                        </label>
                        <input
                          required
                          type="number"
                          value={formData.priceRaw || ""}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              priceRaw: parseInt(e.target.value) || 0,
                            })
                          }
                          className="bg-zinc-50 border border-zinc-200 p-5 rounded-sm focus:border-brand-primary outline-none text-brand-dark font-black font-mono text-sm"
                        />
                      </div>
                      <div className="flex flex-col gap-4">
                        <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest">
                          Tipologia
                        </label>
                        <select
                          value={formData.type}
                          onChange={(e) =>
                            setFormData({ ...formData, type: e.target.value })
                          }
                          className="bg-zinc-50 border border-zinc-200 p-5 rounded-sm focus:border-brand-primary outline-none text-brand-dark font-black uppercase text-xs"
                        >
                          <option value="Apartamento">Apartamento</option>
                          <option value="Moradia">Moradia</option>
                          <option value="Penthouse">Penthouse</option>
                          <option value="Duplex">Duplex</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-8">
                      <div className="flex flex-col gap-4">
                        <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest">
                          Quartos
                        </label>
                        <input
                          type="number"
                          value={formData.bedrooms || ""}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              bedrooms: parseInt(e.target.value) || 0,
                            })
                          }
                          className="bg-zinc-50 border border-zinc-200 p-5 rounded-sm focus:border-brand-primary outline-none text-brand-dark font-black font-mono text-sm"
                        />
                      </div>
                      <div className="flex flex-col gap-4">
                        <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest">
                          Casas de Banho (WC)
                        </label>
                        <input
                          type="number"
                          value={formData.bathrooms || ""}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              bathrooms: parseInt(e.target.value) || 0,
                            })
                          }
                          className="bg-zinc-50 border border-zinc-200 p-5 rounded-sm focus:border-brand-primary outline-none text-brand-dark font-black font-mono text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-8">
                      <div className="flex flex-col gap-4">
                        <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest">
                          Salas
                        </label>
                        <input
                          type="number"
                          value={formData.livingRooms || ""}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              livingRooms: parseInt(e.target.value) || 0,
                            })
                          }
                          className="bg-zinc-50 border border-zinc-200 p-5 rounded-sm focus:border-brand-primary outline-none text-brand-dark font-black font-mono text-sm"
                        />
                      </div>
                      <div className="flex flex-col gap-4">
                        <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest">
                          Área (m²)
                        </label>
                        <input
                          value={formData.area}
                          onChange={(e) =>
                            setFormData({ ...formData, area: e.target.value })
                          }
                          className="bg-zinc-50 border border-zinc-200 p-5 rounded-sm focus:border-brand-primary outline-none text-brand-dark font-black font-mono text-sm"
                          placeholder="250 m²"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-4">
                      <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest">
                        Estado / Status do Imóvel
                      </label>
                      <select
                        value={formData.status}
                        onChange={(e) =>
                          setFormData({ ...formData, status: e.target.value })
                        }
                        className="bg-zinc-50 border border-zinc-200 p-5 rounded-sm focus:border-brand-primary outline-none text-brand-dark font-black uppercase text-xs"
                      >
                        <option value="Disponível">Disponível</option>
                        <option value="Em Negociação">Em Negociação</option>
                        <option value="Reservado">Reservado</option>
                        <option value="Vendido">Vendido</option>
                        <option value="Em Construção">Em Construção</option>
                        <option value="Exclusivo">Exclusivo</option>
                        <option value="Renovado">Renovado</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-4">
                      <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest">
                        Localização (Portugal)
                      </label>
                      <input
                        required
                        value={formData.location}
                        onChange={(e) =>
                          setFormData({ ...formData, location: e.target.value })
                        }
                        className="bg-zinc-50 border border-zinc-200 p-5 rounded-sm focus:border-brand-primary outline-none text-brand-dark font-black text-sm uppercase tracking-widest"
                      />
                    </div>
                  </div>

                  <div className="space-y-10">
                    <div className="flex flex-col gap-4">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest">
                          Galeria de Imagens
                        </label>
                        {useHostingerUpload && hostingerUploadUrl ? (
                          <span className="text-[8px] bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-sm font-black uppercase tracking-wider">
                            Nuvem Hostinger Ativa
                          </span>
                        ) : (
                          <span className="text-[8px] bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-sm font-black uppercase tracking-wider">
                            Local (Base64)
                          </span>
                        )}
                      </div>
                      <div className="bg-zinc-50 border border-zinc-200 p-5 rounded-sm flex flex-col gap-4">
                        {formData.images &&
                          formData.images.filter((img) => img !== "").length >
                            0 && (
                            <div className="grid grid-cols-4 gap-2">
                              {formData.images
                                .filter((img) => img !== "")
                                .map((img, i) => (
                                  <div
                                    key={i}
                                    className="relative group aspect-square rounded-sm overflow-hidden bg-zinc-200"
                                  >
                                    <img
                                      src={img}
                                      alt=""
                                      className="w-full h-full object-cover"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveImage(i)}
                                      className="absolute inset-0 bg-brand-dark/80 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center font-black text-[10px] uppercase tracking-widest"
                                    >
                                      Remover
                                    </button>
                                  </div>
                                ))}
                            </div>
                          )}
                        <button
                          type="button"
                          onClick={() => propertyImagesInputRef.current?.click()}
                          disabled={isUploading}
                          className="w-full bg-brand-dark text-white text-center py-4 px-6 rounded-sm cursor-pointer hover:bg-brand-primary hover:text-brand-dark transition-all font-black text-[10px] uppercase tracking-widest relative overflow-hidden flex items-center justify-center gap-2"
                        >
                          <ImageIcon className="w-4 h-4" />
                          <span>
                            {isUploading ? "A Carregar..." : useHostingerUpload && hostingerUploadUrl ? "Carregar Imagens para o Hostinger" : "Selecionar Imagens (Local)"}
                          </span>
                        </button>
                        <input
                          ref={propertyImagesInputRef}
                          type="file"
                          multiple
                          accept="image/*"
                          className="hidden"
                          onChange={handleImageUpload}
                          disabled={isUploading}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-4">
                      <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest flex items-center justify-between">
                        <span>Vídeo Promocional (Opcional)</span>
                        <span className="text-[7.5px] text-zinc-400 font-sans normal-case font-normal">Carregue o vídeo da propriedade diretamente</span>
                      </label>
                      {formData.videoUrl ? (
                        <div className="flex items-center justify-between bg-[#0a1e36]/5 border border-zinc-200 p-5 rounded-sm h-[58px]">
                          <div className="flex items-center gap-3 text-xs text-brand-dark font-bold truncate">
                            <Video className="w-4 h-4 text-brand-primary shrink-0 animate-pulse" />
                            <span className="truncate font-mono text-[10px]">{formData.videoUrl}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (formData.videoUrl) {
                                deleteFileFromHostinger(formData.videoUrl);
                              }
                              setFormData({ ...formData, videoUrl: "" });
                            }}
                            className="text-[9px] font-black text-red-600 hover:text-red-700 uppercase tracking-wider shrink-0 transition-colors"
                          >
                            Remover Vídeo
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => propertyVideoInputRef.current?.click()}
                            disabled={isUploading}
                            className="bg-brand-dark hover:bg-brand-primary text-white hover:text-brand-dark px-6 rounded-sm text-[9px] font-black uppercase tracking-wider flex items-center justify-center gap-3 cursor-pointer transition-colors w-full h-[58px] border border-zinc-200"
                          >
                            <UploadCloud className="w-4 h-4" />
                            <span>{isUploading ? "A carregar vídeo..." : "Carregar Vídeo Promocional"}</span>
                          </button>
                          <input
                            ref={propertyVideoInputRef}
                            type="file"
                            accept="video/*"
                            onChange={(e) => handleVideoUpload(e, "property")}
                            className="hidden"
                            disabled={isUploading}
                          />
                        </>
                      )}
                    </div>

                    <div className="flex flex-col gap-4">
                      <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest">
                        Descrição Técnica
                      </label>
                      <textarea
                        value={formData.description}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            description: e.target.value,
                          })
                        }
                        rows={6}
                        className="bg-zinc-50 border border-zinc-200 p-5 rounded-sm focus:border-brand-primary outline-none text-brand-muted text-sm leading-relaxed"
                      />
                    </div>

                    <div className="flex flex-col gap-4">
                      <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest">
                        Comodidades (separadas por vírgula)
                      </label>
                      <input
                        value={formData.features?.join(", ")}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            features: e.target.value
                              .split(",")
                              .map((s) => s.trim()),
                          })
                        }
                        className="bg-zinc-50 border border-zinc-200 p-5 rounded-sm focus:border-brand-primary outline-none text-brand-dark font-black text-xs uppercase tracking-widest"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-20 flex gap-8">
                  <button
                    type="submit"
                    className="flex-1 bg-brand-dark text-white p-8 rounded-sm font-black uppercase tracking-[0.3em] text-[11px] shadow-3xl hover:bg-brand-primary transition-all flex items-center justify-center gap-4"
                  >
                    <Save className="w-5 h-5" /> Registo System OS
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPropertyModalOpen(false)}
                    className="px-12 bg-white border-2 border-zinc-100 text-zinc-400 rounded-sm font-black uppercase tracking-[0.3em] text-[10px] hover:border-brand-primary hover:text-brand-dark transition-all"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isProjectModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-10 overflow-hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsProjectModalOpen(false)}
              className="absolute inset-0 bg-brand-dark/95 backdrop-blur-xl"
            />

            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 30 }}
              className="relative bg-white w-full max-w-4xl h-full max-h-[90vh] rounded-sm shadow-3xl flex flex-col overflow-hidden border-t-8 border-brand-primary"
            >
              <div className="p-12 border-b border-zinc-100 flex items-center justify-between">
                <div className="flex flex-col">
                  <h2 className="font-display text-4xl font-black text-brand-dark uppercase tracking-tighter leading-none">
                    {editingProject ? "Editar Projecto" : "Novo Projecto Portefólio"}
                  </h2>
                  <span className="text-[9px] font-mono text-brand-primary font-black uppercase tracking-widest mt-2 underline">
                    Project Showcase Layer [WRITE]
                  </span>
                </div>
                <button
                  onClick={() => setIsProjectModalOpen(false)}
                  className="p-4 bg-zinc-100 text-brand-dark hover:bg-red-500 hover:text-white transition-all rounded-full"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form
                onSubmit={handleProjectSubmit}
                className="flex-1 overflow-y-auto p-12"
              >
                <div className="grid md:grid-cols-2 gap-12">
                  <div className="space-y-10">
                    <div className="flex flex-col gap-4">
                      <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest">
                        Título do Projecto
                      </label>
                      <input
                        required
                        value={projectFormData.title}
                        onChange={(e) =>
                          setProjectFormData({ ...projectFormData, title: e.target.value })
                        }
                        className="bg-zinc-50 border border-zinc-200 p-5 rounded-sm focus:border-brand-primary outline-none text-brand-dark font-black text-sm uppercase tracking-widest"
                        placeholder="Ex: Vivenda Luxo Cartaxo"
                      />
                    </div>

                    <div className="flex flex-col gap-4">
                      <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest">
                        Localização
                      </label>
                      <input
                        required
                        value={projectFormData.location}
                        onChange={(e) =>
                          setProjectFormData({ ...projectFormData, location: e.target.value })
                        }
                        className="bg-zinc-50 border border-zinc-200 p-5 rounded-sm focus:border-brand-primary outline-none text-brand-dark font-black text-sm uppercase tracking-widest"
                        placeholder="Ex: Cartaxo, Santarém"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex flex-col gap-4">
                        <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest">
                          Ano
                        </label>
                        <input
                          required
                          value={projectFormData.year}
                          onChange={(e) =>
                            setProjectFormData({ ...projectFormData, year: e.target.value })
                          }
                          className="bg-zinc-50 border border-zinc-200 p-5 rounded-sm focus:border-brand-primary outline-none text-brand-dark font-black text-sm uppercase tracking-widest"
                          placeholder="Ex: 2024"
                        />
                      </div>
                      <div className="flex flex-col gap-4">
                        <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest">
                          Cliente (Opcional)
                        </label>
                        <input
                          value={projectFormData.client}
                          onChange={(e) =>
                            setProjectFormData({ ...projectFormData, client: e.target.value })
                          }
                          className="bg-zinc-50 border border-zinc-200 p-5 rounded-sm focus:border-brand-primary outline-none text-brand-dark font-black text-sm uppercase tracking-widest"
                          placeholder="Nome do Cliente"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-4">
                      <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest">
                        Tipo de Obra
                      </label>
                      <select
                        value={projectFormData.type}
                        onChange={(e) =>
                          setProjectFormData({ ...projectFormData, type: e.target.value })
                        }
                        className="bg-zinc-50 border border-zinc-200 p-5 rounded-sm focus:border-brand-primary outline-none text-brand-dark font-black text-[10px] uppercase tracking-widest h-[58px]"
                      >
                        <option value="Obra Nova">Obra Nova</option>
                        <option value="Remodelação">Remodelação</option>
                        <option value="Estruturas">Estruturas</option>
                        <option value="Reabilitação">Reabilitação</option>
                        <option value="Outro">Outro</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-4">
                      <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest">
                        Descrição (Opcional)
                      </label>
                      <textarea
                        rows={6}
                        value={projectFormData.description}
                        onChange={(e) =>
                          setProjectFormData({
                            ...projectFormData,
                            description: e.target.value,
                          })
                        }
                        className="bg-zinc-50 border border-zinc-200 p-5 rounded-sm focus:border-brand-primary outline-none text-brand-dark font-medium text-sm resize-none h-[180px]"
                        placeholder="Descreva os detalhes técnicos ou o desafio da obra..."
                      />
                    </div>
                  </div>

                  <div className="space-y-10">
                    <div className="flex flex-col gap-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest">
                            Galeria de Imagens
                          </label>
                          {useHostingerUpload && hostingerUploadUrl ? (
                            <span className="text-[7px] bg-emerald-100 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 rounded-sm font-black uppercase tracking-wider">
                              Hostinger
                            </span>
                          ) : (
                            <span className="text-[7px] bg-amber-100 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded-sm font-black uppercase tracking-wider">
                              Local
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => projectImagesInputRef.current?.click()}
                          disabled={isUploading}
                          className="bg-brand-dark hover:bg-brand-primary text-white hover:text-brand-dark px-5 py-2 rounded-sm text-[8px] font-black uppercase tracking-widest cursor-pointer transition-all flex items-center gap-2"
                        >
                          <ImageIcon className="w-3 h-3" />
                          <span>
                            {isUploading ? "A Carregar..." : useHostingerUpload && hostingerUploadUrl ? "Upload para Hostinger" : "Upload (Local)"}
                          </span>
                        </button>
                        <input
                          ref={projectImagesInputRef}
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                          disabled={isUploading}
                        />
                      </div>

                      <div className="grid grid-cols-4 gap-4">
                        {projectFormData.images?.map((img, i) => (
                          <div
                            key={i}
                            className="aspect-square rounded-sm bg-zinc-100 relative group overflow-hidden border border-zinc-200"
                          >
                            {img ? (
                              <>
                                <img
                                  src={img}
                                  alt=""
                                  className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-brand-dark/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveImage(i)}
                                    className="bg-white p-2 rounded-full text-red-500 hover:scale-110 transition-transform shadow-lg"
                                    title="Remover imagem"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </>
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-zinc-200">
                                <ImageIcon className="w-6 h-6" />
                              </div>
                            )}
                          </div>
                        ))}
                        {isUploading && (
                          <div className="aspect-square rounded-sm border-2 border-dashed border-zinc-200 flex flex-col items-center justify-center animate-pulse">
                            <div className="w-6 h-6 border-2 border-brand-primary border-t-transparent rounded-full animate-spin mb-2" />
                            <span className="text-[7px] font-mono uppercase text-zinc-400">
                              SYNC...
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col gap-4 mt-6">
                      <label className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-widest flex items-center justify-between">
                        <span>Vídeo da Obra / Drone (Opcional)</span>
                        <span className="text-[7.5px] text-zinc-400 font-sans normal-case font-normal">Carregue o vídeo da obra diretamente</span>
                      </label>
                      {projectFormData.videoUrl ? (
                        <div className="flex items-center justify-between bg-[#0a1e36]/5 border border-zinc-200 p-5 rounded-sm h-[58px]">
                          <div className="flex items-center gap-3 text-xs text-brand-dark font-bold truncate">
                            <Video className="w-4 h-4 text-brand-primary shrink-0 animate-pulse" />
                            <span className="truncate font-mono text-[10px]">{projectFormData.videoUrl}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (projectFormData.videoUrl) {
                                deleteFileFromHostinger(projectFormData.videoUrl);
                              }
                              setProjectFormData({ ...projectFormData, videoUrl: "" });
                            }}
                            className="text-[9px] font-black text-red-600 hover:text-red-700 uppercase tracking-wider shrink-0 transition-colors"
                          >
                            Remover Vídeo
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => projectVideoInputRef.current?.click()}
                            disabled={isUploading}
                            className="bg-brand-dark hover:bg-brand-primary text-white hover:text-brand-dark px-6 rounded-sm text-[9px] font-black uppercase tracking-wider flex items-center justify-center gap-3 cursor-pointer transition-colors w-full h-[58px] border border-zinc-200"
                          >
                            <UploadCloud className="w-4 h-4" />
                            <span>{isUploading ? "A carregar vídeo..." : "Carregar Vídeo da Obra / Drone"}</span>
                          </button>
                          <input
                            ref={projectVideoInputRef}
                            type="file"
                            accept="video/*"
                            onChange={(e) => handleVideoUpload(e, "project")}
                            className="hidden"
                            disabled={isUploading}
                          />
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-20 flex gap-8">
                  <button
                    type="submit"
                    className="flex-1 bg-brand-dark text-white p-8 rounded-sm font-black uppercase tracking-[0.3em] text-[11px] shadow-3xl hover:bg-brand-primary transition-all flex items-center justify-center gap-4"
                  >
                    <Save className="w-5 h-5" /> {editingProject ? "Confirmar Edição" : "Publicar no Site"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsProjectModalOpen(false)}
                    className="px-12 bg-white border-2 border-zinc-100 text-zinc-400 rounded-sm font-black uppercase tracking-[0.3em] text-[10px] hover:border-brand-primary hover:text-brand-dark transition-all"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {(propertyToDelete || projectToDelete || requestToDelete) && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 md:p-10">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { setPropertyToDelete(null); setProjectToDelete(null); setRequestToDelete(null); }}
              className="absolute inset-0 bg-brand-dark/95 backdrop-blur-md"
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="relative bg-white w-full max-w-md p-8 md:p-10 rounded-sm shadow-3xl flex flex-col border-t-8 border-red-500 overflow-hidden z-10"
            >
              <h3 className="font-display text-2xl font-black text-brand-dark uppercase tracking-tighter mb-4">
                Confirmar Remoção
              </h3>

              <p className="text-zinc-[650] text-sm mb-8 leading-relaxed font-sans">
                Tem a certeza que deseja eliminar permanentemente {propertyToDelete ? "o imóvel" : projectToDelete ? "o projecto" : "a solicitação de"} <span className="font-black text-brand-dark">"{propertyToDelete?.title || projectToDelete?.title || requestToDelete?.userName}"</span>? Esta ação é irreversível e removerá o registo definitivamente.
              </p>

              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={
                    propertyToDelete 
                      ? confirmDeleteProperty 
                      : projectToDelete 
                      ? confirmDeleteProject 
                      : confirmDeleteRequest
                  }
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white py-4 px-6 rounded-sm font-black uppercase tracking-widest text-[10px] transition-all"
                >
                  Confirmar e Eliminar
                </button>
                <button
                  type="button"
                  onClick={() => { setPropertyToDelete(null); setProjectToDelete(null); setRequestToDelete(null); }}
                  className="bg-zinc-100 hover:bg-zinc-200 text-zinc-500 py-4 px-6 rounded-sm font-black uppercase tracking-widest text-[10px] transition-all"
                >
                  Cancelar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {previewImageUrl && (
          <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPreviewImageUrl(null)}
              className="absolute inset-0 bg-brand-dark/95 backdrop-blur-md"
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="relative bg-white w-full max-w-4xl p-6 rounded-sm shadow-3xl flex flex-col overflow-hidden z-10 border-t-8 border-brand-primary"
            >
              <div className="flex items-center justify-between border-b border-zinc-100 pb-4 mb-4">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-brand-primary" />
                  <span className="font-display font-black text-brand-dark uppercase tracking-tight text-sm">
                    Visualização do Anexo
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewImageUrl(null)}
                  className="w-10 h-10 bg-zinc-50 hover:bg-zinc-100 rounded-full flex items-center justify-center text-zinc-400 hover:text-brand-dark transition-colors"
                  title="Fechar"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {previewImageUrl.startsWith("data:image/") || /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(previewImageUrl.toLowerCase()) ? (
                <div className="w-full max-h-[70vh] bg-zinc-50 rounded-sm overflow-auto flex items-center justify-center border border-zinc-200/60 p-2">
                  <img
                    src={previewImageUrl}
                    alt="Visualização do anexo"
                    className="max-w-full max-h-[65vh] object-contain select-none"
                    referrerPolicy="no-referrer"
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 px-8 text-center bg-zinc-50 border border-zinc-200 rounded-sm">
                  <FileText className="w-16 h-16 text-brand-muted mb-4" />
                  <h4 className="font-display text-lg font-black text-brand-dark uppercase tracking-tight mb-2">Ficheiro Documento / Dados de Base de Dados</h4>
                  <p className="text-zinc-[650] text-xs font-sans max-w-md mb-6 leading-relaxed">
                    Este ficheiro está resguardado localmente na base de dados (Base64). Para o carregar em tamanho original ou noutra tab, clique para copiar todo o código binário e cole-o no seu browser.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(previewImageUrl);
                      alert("Dados do anexo copiados com sucesso!");
                    }}
                    className="bg-brand-dark hover:bg-brand-primary text-white hover:text-brand-dark py-3 px-6 rounded-sm text-[10px] uppercase font-black tracking-widest transition-colors flex items-center gap-2"
                  >
                    <Copy className="w-4 h-4" />
                    <span>Copiar Dados do Ficheiro</span>
                  </button>
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-zinc-100 pt-4 mt-4">
                <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">
                  {previewImageUrl.startsWith("data:") ? "Ficheiro em Base64" : "Ficheiro remoto CDN"}
                </span>
                <div className="flex gap-3 w-full sm:w-auto">
                  {!previewImageUrl.startsWith("data:") && (
                    <a
                      href={previewImageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 sm:flex-initial bg-brand-dark hover:bg-brand-primary text-white hover:text-brand-dark py-3 px-6 rounded-sm text-[10px] font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-2"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Abrir noutro separador</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setPreviewImageUrl(null)}
                    className="flex-1 sm:flex-initial bg-zinc-100 hover:bg-zinc-200 text-zinc-500 py-3 px-6 rounded-sm text-[10px] font-black uppercase tracking-widest transition-colors text-center"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
