import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Map as MapIcon,
  List,
  Ruler,
  BedDouble,
  Bath,
  Maximize2,
  Calendar,
  ShieldCheck,
  Building2,
  Phone,
  ArrowRight,
  Info,
  CheckCircle2,
  X,
  Sofa,
  ExternalLink,
} from "lucide-react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";

// Fix leaflet marker icon issue
const DefaultIcon = L.icon({
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

const CITIES = [
  "Lisboa",
  "Porto",
  "Cascais",
  "Sintra",
  "Braga",
  "Almada",
  "Faro",
  "Coimbra",
  "Aveiro",
  "Évora",
];

import {
  collection,
  getDocs,
  query,
  orderBy,
  addDoc,
  serverTimestamp,
  doc,
  updateDoc,
  increment,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { Property } from "./AdminPage";

export default function RealEstatePage({ onBack }: { onBack: () => void }) {
  const [properties, setProperties] = useState<Property[]>([]);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(
    null,
  );
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [viewingVideo, setViewingVideo] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);
  const [requestFormData, setRequestFormData] = useState({
    userName: "",
    userEmail: "",
    userPhone: "",
    message: "",
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setViewingVideo(false);
  }, [selectedProperty]);

  useEffect(() => {
    // Prevent horizontal scroll globally
    document.documentElement.style.overflowX = 'hidden';
    document.body.style.overflowX = 'hidden';
    return () => {
      document.documentElement.style.overflowX = '';
      document.body.style.overflowX = '';
    };
  }, []);

  const handlePropertyClick = async (prop: Property) => {
    setSelectedProperty(prop);
    setCurrentImageIndex(0);
    try {
      const propRef = doc(db, "properties", prop.id);
      await updateDoc(propRef, {
        views: increment(1),
      });
      setProperties((prev) =>
        prev.map((p) =>
          p.id === prop.id ? { ...p, views: (p.views || 0) + 1 } : p,
        ),
      );
    } catch (error) {
      console.error("Error updating views:", error);
    }
  };

  useEffect(() => {
    const fetchProperties = async () => {
      try {
        const q = query(
          collection(db, "properties"),
        );
        const querySnapshot = await getDocs(q);
        const fetchedProperties = querySnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Property[];
        setProperties(fetchedProperties);
      } catch (error) {
        console.error("Error fetching properties:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProperties();
  }, []);

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProperty) return;

    setIsSubmittingRequest(true);
    try {
      await addDoc(collection(db, "requests"), {
        propertyId: selectedProperty.id,
        propertyTitle: selectedProperty.title,
        userName: requestFormData.userName,
        userEmail: requestFormData.userEmail,
        userPhone: requestFormData.userPhone,
        message: requestFormData.message,
        status: "pending",
        createdAt: serverTimestamp(),
      });
      setIsRequestModalOpen(false);
      setIsSuccessModalOpen(true);
      setRequestFormData({
        userName: "",
        userEmail: "",
        userPhone: "",
        message: "",
      });
    } catch (error) {
      console.error("Error submitting request:", error);
      alert("Ocorreu um erro ao submeter a solicitação. Tente novamente.");
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  const nextImage = () => {
    if (selectedProperty) {
      setCurrentImageIndex(
        (prev) => (prev + 1) % selectedProperty.images.length,
      );
    }
  };

  const prevImage = () => {
    if (selectedProperty) {
      setCurrentImageIndex(
        (prev) =>
          (prev - 1 + selectedProperty.images.length) %
          selectedProperty.images.length,
      );
    }
  };

  const [typeFilter, setTypeFilter] = useState<string>("All");
  const [bedroomFilter, setBedroomFilter] = useState<string>("All");
  const [priceRange, setPriceRange] = useState<{ min: string; max: string }>({
    min: "",
    max: "",
  });
  const [areaRange, setAreaRange] = useState<{ min: string; max: string }>({
    min: "",
    max: "",
  });
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [hideSold, setHideSold] = useState<boolean>(true);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const MAX_PRICE_LIMIT = 2000000;
  const MAX_AREA_LIMIT = 600;

  const availableFeatures = [
    "Piscina Privada",
    "Garagem",
    "Domótica",
    "Vista Panorâmica",
    "Ginásio",
    "Painéis Solares",
  ];

  const filteredProperties = properties.filter((p) => {
    const typeMatch = typeFilter === "All" || p.type === typeFilter;
    const bedroomMatch =
      bedroomFilter === "All" || p.bedrooms >= parseInt(bedroomFilter);

    const pArea = parseInt(p.area.replace(/\D/g, ""));

    const minPriceMatch =
      priceRange.min === "" || p.priceRaw >= parseInt(priceRange.min);
    const maxPriceMatch =
      priceRange.max === "" || p.priceRaw <= parseInt(priceRange.max);

    const minAreaInt = parseInt(areaRange.min) || 0;
    const maxAreaInt = parseInt(areaRange.max) || Infinity;
    const areaMatch = pArea >= minAreaInt && pArea <= maxAreaInt;

    const featuresMatch =
      selectedFeatures.length === 0 ||
      selectedFeatures.every((f) => p.features.includes(f));

    const cityMatch =
      selectedCities.length === 0 ||
      selectedCities.some((city) => p.location.includes(city));

    const soldMatch = !hideSold || p.status !== "Vendido";

    return (
      typeMatch &&
      bedroomMatch &&
      minPriceMatch &&
      maxPriceMatch &&
      areaMatch &&
      featuresMatch &&
      cityMatch &&
      soldMatch
    );
  });

  useEffect(() => {
    // Scroll handling is now managed by the modal's internal scroll
  }, [selectedProperty]);

  const handleImageError = (
    e: React.SyntheticEvent<HTMLImageElement, Event>,
  ) => {
    const target = e.target as HTMLImageElement;
    // Fallback to a guaranteed high-quality real estate image ID that is crisp and fully in-focus
    target.src =
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80";
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Background Blueprint Grid */}
      <div className="fixed inset-0 bg-blueprint opacity-[0.03] pointer-events-none" />

      {isLoading && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white">
          <div className="w-16 h-16 border-4 border-brand-primary border-t-transparent rounded-full animate-spin mb-8"></div>
          <p className="text-xs font-black uppercase tracking-widest text-brand-dark">
            A Carregar Ativos...
          </p>
        </div>
      )}

      {/* Success Modal */}
      {isSuccessModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => setIsSuccessModalOpen(false)}
            className="absolute inset-0 bg-brand-dark/90 backdrop-blur-md"
          />
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative bg-white p-12 rounded-[40px] shadow-2xl max-w-lg w-full text-center border-t-8 border-brand-primary"
          >
            <div className="w-24 h-24 bg-brand-primary/20 rounded-full flex items-center justify-center mx-auto mb-8">
              <ShieldCheck className="w-12 h-12 text-brand-primary" />
            </div>
            <h3 className="font-display text-4xl font-black text-brand-dark uppercase tracking-tight mb-6">
              Interesse Registado
            </h3>
            <p className="text-brand-muted text-lg mb-10">
              A nossa equipa comercial entrará em contacto muito brevemente para
              lhe providenciar todos os detalhes técnicos deste imóvel.
            </p>
            <button
              onClick={() => setIsSuccessModalOpen(false)}
              className="w-full bg-brand-dark text-white font-black py-6 rounded-sm uppercase tracking-widest text-xs hover:bg-brand-primary transition-all shadow-xl"
            >
              Concluir
            </button>
          </motion.div>
        </div>
      )}

      {/* Request Modal */}
      {isRequestModalOpen && selectedProperty && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 pb-20 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => setIsRequestModalOpen(false)}
            className="fixed inset-0 bg-brand-dark/90 backdrop-blur-md"
          />
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative bg-white p-8 md:p-12 rounded-[20px] shadow-2xl max-w-lg w-full border-t-8 border-brand-primary"
          >
            <button
              onClick={() => setIsRequestModalOpen(false)}
              className="absolute top-6 right-6 text-brand-dark/40 hover:text-brand-dark p-2"
            >
              <X className="w-6 h-6" />
            </button>
            <h3 className="font-display text-3xl font-black text-brand-dark uppercase tracking-tight mb-2">
              Solicitar Reunião
            </h3>
            <p className="text-brand-dark/60 text-sm mb-8 font-mono">
              Imóvel: {selectedProperty.title}
            </p>
            <form
              onSubmit={handleRequestSubmit}
              className="space-y-6 text-left"
            >
              <div className="space-y-2">
                <label className="text-[10px] font-mono font-bold text-brand-primary uppercase tracking-[0.2em] ml-1">
                  Nome Completo
                </label>
                <input
                  required
                  type="text"
                  value={requestFormData.userName}
                  onChange={(e) =>
                    setRequestFormData({
                      ...requestFormData,
                      userName: e.target.value,
                    })
                  }
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-sm px-5 py-4 text-brand-dark font-medium focus:outline-none focus:border-brand-primary transition-colors"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-mono font-bold text-brand-primary uppercase tracking-[0.2em] ml-1">
                  E-mail
                </label>
                <input
                  required
                  type="email"
                  value={requestFormData.userEmail}
                  onChange={(e) =>
                    setRequestFormData({
                      ...requestFormData,
                      userEmail: e.target.value,
                    })
                  }
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-sm px-5 py-4 text-brand-dark font-medium focus:outline-none focus:border-brand-primary transition-colors"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-mono font-bold text-brand-primary uppercase tracking-[0.2em] ml-1">
                  Telefone
                </label>
                <input
                  required
                  type="tel"
                  value={requestFormData.userPhone}
                  onChange={(e) =>
                    setRequestFormData({
                      ...requestFormData,
                      userPhone: e.target.value,
                    })
                  }
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-sm px-5 py-4 text-brand-dark font-medium focus:outline-none focus:border-brand-primary transition-colors"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-mono font-bold text-brand-primary uppercase tracking-[0.2em] ml-1">
                  Mensagem (Opcional)
                </label>
                <textarea
                  rows={3}
                  value={requestFormData.message}
                  onChange={(e) =>
                    setRequestFormData({
                      ...requestFormData,
                      message: e.target.value,
                    })
                  }
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-sm px-5 py-4 text-brand-dark font-medium focus:outline-none focus:border-brand-primary transition-colors resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={isSubmittingRequest}
                className="w-full bg-brand-primary text-brand-dark font-black py-5 mt-4 rounded-sm uppercase tracking-widest text-[11px] hover:brightness-110 transition-all shadow-xl disabled:opacity-50"
              >
                {isSubmittingRequest ? "A Enviar..." : "Enviar Solicitação"}
              </button>
            </form>
          </motion.div>
        </div>
      )}

      <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-16 md:py-24 relative z-10 w-full overflow-hidden">
        {/* Main Content (Grid/Map/Hero) */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col gap-8 md:gap-12 w-full"
        >
          <div className="flex-1 min-w-0 w-full">
            {/* Sales Hero */}
            <div className="mb-10 md:mb-16 flex flex-col md:flex-row justify-between items-start md:items-end gap-8 md:gap-12 w-full">
              <div className="max-w-full w-full overflow-hidden shrink flex-1">
                <div className="flex items-center gap-4 mb-4 md:mb-6 pt-16 lg:pt-0">
                  <span className="text-brand-primary font-mono text-[9px] md:text-[10px] uppercase tracking-[0.3em] font-black">
                    Imóveis
                  </span>
                  <div className="flex-1 h-px bg-brand-primary/20" />
                  <span className="text-brand-dark font-mono text-[8px] md:text-[9px] font-black uppercase tracking-widest">
                    {filteredProperties.length} Ativos
                  </span>
                </div>
                <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl xl:text-7xl font-black text-brand-dark uppercase leading-tight tracking-tight mb-4 md:mb-8 break-words max-w-full">
                  Propriedades <br />
                  <span className="text-brand-primary font-light">
                    Exclusivas
                  </span>
                </h1>
              </div>

              <div className="flex bg-zinc-50 p-1 rounded-sm border border-zinc-100 shadow-sm w-full md:w-auto overflow-x-auto no-scrollbar shrink-0">
                <button
                  onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                  className={`px-3 md:px-6 py-3 md:py-4 rounded-sm font-black text-[9px] uppercase tracking-[0.3em] transition-all flex items-center gap-2 md:gap-3 shrink-0 ${isSidebarOpen ? "bg-brand-primary text-brand-dark shadow-md" : "text-zinc-400 hover:text-brand-dark"}`}
                >
                  <Info className="w-4 h-4" /> <span className="hidden sm:inline">Filtros</span><span className="sm:hidden">Filtrar</span>
                </button>
                <div className="w-px h-full bg-zinc-200 mx-1 md:mx-2" />
                <button
                  onClick={() => setViewMode("list")}
                  className={`px-4 md:px-8 py-3 md:py-4 rounded-sm font-black text-[9px] uppercase tracking-[0.3em] transition-all flex items-center gap-2 md:gap-3 shrink-0 ${viewMode === "list" ? "bg-brand-dark text-white shadow-lg" : "text-zinc-400 hover:text-brand-dark"}`}
                >
                  <List className="w-4 h-4" /> <span className="hidden sm:inline">Grelha</span>
                </button>
                <button
                  onClick={() => setViewMode("map")}
                  className={`px-4 md:px-8 py-3 md:py-4 rounded-sm font-black text-[9px] uppercase tracking-[0.3em] transition-all flex items-center gap-2 md:gap-3 shrink-0 ${viewMode === "map" ? "bg-brand-dark text-white shadow-lg" : "text-zinc-400 hover:text-brand-dark"}`}
                >
                  <MapIcon className="w-4 h-4" /> <span className="hidden sm:inline">Mapa</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12 relative items-start w-full">
              <main
                className={`transition-all duration-300 order-1 w-full ${isSidebarOpen ? "lg:col-span-9" : "lg:col-span-12"}`}
              >
                {viewMode === "list" ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-16 w-full">
                    {filteredProperties.map((prop) => (
                      <motion.div
                        key={prop.id}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="group cursor-pointer bg-white w-full"
                        onClick={() => handlePropertyClick(prop)}
                      >
                        <div className="relative aspect-[16/10] overflow-hidden rounded-sm border-2 border-brand-dark mb-4 md:mb-8 shadow-xl">
                          {prop.images && prop.images[0] ? (
                            <img
                              src={prop.images[0]}
                              alt={prop.title}
                              onError={handleImageError}
                              className="w-full h-full object-cover transition-all duration-700 group-hover:scale-105 group-hover:brightness-[1.03]"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="w-full h-full bg-zinc-200" />
                          )}
                          <div className="absolute top-6 left-6 flex flex-col gap-2">
                            <span className="bg-brand-dark text-white text-[8px] font-black px-4 py-1.5 rounded-sm uppercase tracking-[0.2em]">
                              {prop.type}
                            </span>
                            <span
                              className={`${
                                prop.status === "Vendido"
                                  ? "bg-red-600 text-white shadow-md"
                                  : prop.status === "Em Negociação"
                                    ? "bg-amber-500 text-white shadow-md"
                                    : prop.status === "Reservado"
                                      ? "bg-blue-600 text-white shadow-md"
                                      : "bg-brand-primary text-brand-dark"
                              } text-[8px] font-black px-4 py-1.5 rounded-sm uppercase tracking-[0.2em]`}
                            >
                              {prop.status || "Disponível"}
                            </span>
                          </div>
                          {prop.status === "Vendido" && (
                            <div className="absolute inset-0 bg-brand-dark/70 backdrop-blur-[2px] flex items-center justify-center pointer-events-none z-10 animate-fade-in">
                              <div className="border-[6px] border-red-500 text-red-500 font-display text-3xl font-black uppercase tracking-[0.25em] px-6 py-2 rounded-sm transform -rotate-12 shadow-2xl scale-110">
                                Vendido
                              </div>
                            </div>
                          )}
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-dark/80 to-transparent p-10 opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="flex items-center justify-between text-white">
                              <div className="flex items-center gap-6">
                                <div className="flex flex-col">
                                  <span className="text-[8px] uppercase tracking-widest text-brand-primary font-black mb-1">
                                    DORM
                                  </span>
                                  <span className="text-xl font-black">
                                    {prop.bedrooms}
                                  </span>
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[8px] uppercase tracking-widest text-brand-primary font-black mb-1">
                                    ÁREA
                                  </span>
                                  <span className="text-xl font-black">
                                    {prop.area}
                                  </span>
                                </div>
                              </div>
                              <div className="w-12 h-12 bg-brand-primary rounded-full flex items-center justify-center text-brand-dark shadow-2xl scale-0 group-hover:scale-100 transition-transform duration-500 delay-100">
                                <ArrowRight className="w-6 h-6" />
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex justify-between items-start gap-4">
                          <div>
                            <h3 className="font-display text-lg md:text-xl font-black text-brand-dark uppercase tracking-tight group-hover:text-brand-primary transition-colors mb-1 leading-none">
                              {prop.title}
                            </h3>
                            <p className="text-brand-muted font-mono text-[8px] md:text-[9px] uppercase tracking-widest flex items-center gap-2 font-bold">
                              <MapPin className="w-3 h-3 text-brand-primary" />{" "}
                              {prop.location}
                            </p>
                          </div>
                          <div className="text-base md:text-lg font-display font-black text-brand-dark">
                            {prop.price}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                    {filteredProperties.length === 0 && (
                      <div className="col-span-full py-20 md:py-32 text-center border-4 border-dashed border-zinc-100 bg-zinc-50/50">
                        <div className="w-16 h-16 md:w-20 md:h-20 bg-zinc-200 rounded-full flex items-center justify-center mx-auto mb-6 md:mb-8">
                          <Info className="w-8 h-8 md:w-10 md:h-10 text-zinc-400" />
                        </div>
                        <h3 className="text-xl md:text-2xl font-black text-brand-dark uppercase tracking-tight mb-4 px-4">
                          Nenhum Imóvel Encontrado
                        </h3>
                        <p className="text-brand-muted max-w-sm mx-auto px-6 text-sm">
                          Tente ajustar os parâmetros técnicos da sua pesquisa.
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="h-[450px] md:h-[750px] w-full rounded-sm overflow-hidden shadow-3xl border-2 border-brand-dark relative">
                    <MapContainer
                      center={[38.75, -9.35]}
                      zoom={11}
                      className="h-full w-full grayscale opacity-90 contrast-125"
                    >
                      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                      {filteredProperties.map((prop) => (
                        <Marker key={prop.id} position={[prop.lat, prop.lng]}>
                          <Popup closeButton={false} className="custom-popup">
                            <div className="p-0 overflow-hidden w-64 bg-white border border-brand-dark shadow-2xl">
                              {prop.images && prop.images[0] ? (
                                <img
                                  src={prop.images[0]}
                                  onError={handleImageError}
                                  className="w-full h-32 object-cover"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div className="w-full h-32 bg-zinc-200" />
                              )}
                              <div className="p-6">
                                <h4 className="font-display font-black text-xl text-brand-dark uppercase tracking-tighter mb-1 leading-none">
                                  {prop.title}
                                </h4>
                                <p className="text-brand-primary font-black text-lg mb-4">
                                  {prop.price}
                                </p>
                                <button
                                  className="w-full bg-brand-dark text-white py-3 font-black uppercase text-[10px] tracking-widest hover:bg-brand-primary transition-colors"
                                  onClick={() => handlePropertyClick(prop)}
                                >
                                  Especificações
                                </button>
                              </div>
                            </div>
                          </Popup>
                        </Marker>
                      ))}
                    </MapContainer>
                    <div className="absolute top-6 right-6 bg-brand-dark p-4 rounded-sm border border-brand-primary flex items-center gap-3 shadow-2xl z-[1000]">
                      <span className="w-2 h-2 rounded-full bg-brand-primary animate-pulse" />
                      <span className="text-[9px] font-mono text-white/60 tracking-widest uppercase">
                        Mapa de Ativos em Direto
                      </span>
                    </div>
                  </div>
                )}
              </main>

              {/* Refined Filters Sidebar - Collapsible & RIGHT positioned on Desktop */}
              <aside
                className={`transition-all duration-300 order-2 ${
                  isSidebarOpen
                    ? "fixed inset-0 z-[200] lg:relative lg:inset-auto lg:col-span-3 block"
                    : "hidden"
                }`}
              >
                {/* Mobile Backdrop */}
                {isSidebarOpen && (
                  <div
                    className="fixed inset-0 bg-brand-dark/40 backdrop-blur-sm lg:hidden"
                    onClick={() => setIsSidebarOpen(false)}
                  />
                )}

                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="relative z-[201] h-full lg:h-auto overflow-y-auto lg:overflow-visible bg-white lg:bg-transparent w-[85%] ml-auto lg:w-full lg:ml-0 shadow-2xl lg:shadow-none"
                >
                  <div className="bg-zinc-50 p-8 md:p-10 rounded-sm border-t-8 border-brand-dark shadow-sm min-h-full">
                    <div className="flex items-center justify-between mb-10 pb-6 border-b border-zinc-200 pt-10 lg:pt-0">
                      <h3 className="font-black text-[10px] uppercase tracking-[0.3em] text-brand-dark">
                        Filtros Avançados
                      </h3>
                      <div className="flex items-center gap-4">
                        <button
                          onClick={() => {
                            setTypeFilter("All");
                            setBedroomFilter("All");
                            setPriceRange({ min: "", max: "" });
                            setAreaRange({ min: "", max: "" });
                            setSelectedFeatures([]);
                            setSelectedCities([]);
                            setHideSold(true);
                          }}
                          className="text-[8px] font-bold text-zinc-400 hover:text-brand-primary uppercase tracking-widest"
                        >
                          Limpar
                        </button>
                        <button
                          onClick={() => setIsSidebarOpen(false)}
                          className="lg:hidden text-brand-dark p-2 -mr-2"
                          aria-label="Fecar filtros"
                        >
                          <X className="w-6 h-6" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-10">
                      {/* Disponibilidade */}
                      <div className="flex flex-col gap-4">
                        <label className="text-[9px] font-mono font-black text-brand-muted uppercase tracking-widest">
                          Disponibilidade
                        </label>
                        <button
                          onClick={() => setHideSold(!hideSold)}
                          className="w-full flex items-center justify-between p-3 border border-zinc-200 bg-white group hover:border-brand-primary transition-colors"
                        >
                          <span className="text-[8px] font-black uppercase tracking-widest text-brand-dark">
                            Ocultar Imóveis Vendidos
                          </span>
                          <div
                            className={`w-4 h-4 border-2 flex items-center justify-center transition-colors ${hideSold ? "bg-brand-primary border-brand-primary" : "border-zinc-200"}`}
                          >
                            {hideSold && (
                              <CheckCircle2 className="w-3 h-3 text-brand-dark" />
                            )}
                          </div>
                        </button>
                      </div>

                      {/* Localização */}
                      <div className="flex flex-col gap-4">
                        <label className="text-[9px] font-mono font-black text-brand-muted uppercase tracking-widest">
                          Região / Cidade
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {CITIES.map((city) => (
                            <button
                              key={city}
                              onClick={() => {
                                setSelectedCities((prev) =>
                                  prev.includes(city)
                                    ? prev.filter((c) => c !== city)
                                    : [...prev, city],
                                );
                              }}
                              className={`px-3 py-2 text-[7.5px] font-black uppercase tracking-widest border transition-all ${selectedCities.includes(city) ? "bg-brand-primary text-brand-dark border-brand-primary" : "bg-white text-zinc-400 border-zinc-200 hover:border-brand-primary"}`}
                            >
                              {city}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Tipologia */}
                      <div className="flex flex-col gap-3">
                        <label className="text-[9px] font-mono font-black text-brand-muted uppercase tracking-widest">
                          Ativo
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {["All", "Apartamento", "Moradia", "Penthouse"].map(
                            (type) => (
                              <button
                                key={type}
                                onClick={() => setTypeFilter(type)}
                                className={`p-3 text-[8.5px] font-black uppercase tracking-widest border transition-all ${typeFilter === type ? "bg-brand-dark text-white border-brand-dark" : "bg-white text-zinc-400 border-zinc-200 hover:border-brand-primary"}`}
                              >
                                {type === "All" ? "Todos" : type}
                              </button>
                            ),
                          )}
                        </div>
                      </div>

                      {/* Investimento (Range UI) */}
                      <div className="flex flex-col gap-6">
                        <label className="text-[9px] font-mono font-black text-brand-muted uppercase tracking-widest">
                          Investimento (€)
                        </label>
                        <div className="flex flex-col gap-4">
                          <div className="flex items-center justify-between">
                            <span className="text-[8px] font-bold text-zinc-400">
                              MIN
                            </span>
                            <span className="text-[10px] font-black text-brand-dark font-mono">
                              {priceRange.min
                                ? new Intl.NumberFormat("pt-PT", {
                                    style: "currency",
                                    currency: "EUR",
                                  })
                                    .format(parseInt(priceRange.min))
                                    .replace(/,00/, "")
                                : "0 €"}
                            </span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max={MAX_PRICE_LIMIT}
                            step="50000"
                            value={priceRange.min || 0}
                            onChange={(e) =>
                              setPriceRange((prev) => ({
                                ...prev,
                                min:
                                  e.target.value === "0" ? "" : e.target.value,
                              }))
                            }
                            className="w-full h-1 bg-zinc-100 rounded-lg appearance-none cursor-pointer accent-brand-primary"
                          />

                          <div className="flex items-center justify-between">
                            <span className="text-[8px] font-bold text-zinc-400">
                              MAX
                            </span>
                            <span className="text-[10px] font-black text-brand-primary font-mono">
                              {priceRange.max
                                ? new Intl.NumberFormat("pt-PT", {
                                    style: "currency",
                                    currency: "EUR",
                                  })
                                    .format(parseInt(priceRange.max))
                                    .replace(/,00/, "")
                                : "Sem Limite"}
                            </span>
                          </div>
                          <input
                            type="range"
                            min="500000"
                            max={MAX_PRICE_LIMIT}
                            step="100000"
                            value={priceRange.max || MAX_PRICE_LIMIT}
                            onChange={(e) =>
                              setPriceRange((prev) => ({
                                ...prev,
                                max:
                                  e.target.value === MAX_PRICE_LIMIT.toString()
                                    ? ""
                                    : e.target.value,
                              }))
                            }
                            className="w-full h-1 bg-zinc-100 rounded-lg appearance-none cursor-pointer accent-brand-primary"
                          />
                        </div>
                      </div>

                      {/* Quartos (Bedrooms) */}
                      <div className="flex flex-col gap-3">
                        <label className="text-[9px] font-mono font-black text-brand-muted uppercase tracking-widest">
                          Quartos (Mínimo)
                        </label>
                        <div className="flex gap-2">
                          {["All", "1", "2", "3", "4+"].map((val) => (
                            <button
                              key={val}
                              onClick={() =>
                                setBedroomFilter(val === "4+" ? "4" : val)
                              }
                              className={`flex-1 p-3 text-[8.5px] font-black border transition-all ${bedroomFilter === (val === "4+" ? "4" : val) ? "bg-brand-dark text-white border-brand-dark" : "bg-white text-zinc-400 border-zinc-200 hover:border-brand-primary"}`}
                            >
                              {val}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Área (Range UI) */}
                      <div className="flex flex-col gap-6">
                        <label className="text-[9px] font-mono font-black text-brand-muted uppercase tracking-widest">
                          Área Útil (m²)
                        </label>
                        <div className="flex flex-col gap-4">
                          <div className="flex items-center justify-between">
                            <span className="text-[8px] font-bold text-zinc-400">
                              MIN
                            </span>
                            <span className="text-[10px] font-black text-brand-dark font-mono">
                              {areaRange.min || 0} m²
                            </span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max={MAX_AREA_LIMIT}
                            step="10"
                            value={areaRange.min || 0}
                            onChange={(e) =>
                              setAreaRange((prev) => ({
                                ...prev,
                                min:
                                  e.target.value === "0" ? "" : e.target.value,
                              }))
                            }
                            className="w-full h-1 bg-zinc-100 rounded-lg appearance-none cursor-pointer accent-brand-primary"
                          />

                          <div className="flex items-center justify-between">
                            <span className="text-[8px] font-bold text-zinc-400">
                              MAX
                            </span>
                            <span className="text-[10px] font-black text-brand-primary font-mono">
                              {areaRange.max
                                ? `${areaRange.max} m²`
                                : "Sem Limite"}
                            </span>
                          </div>
                          <input
                            type="range"
                            min="50"
                            max={MAX_AREA_LIMIT}
                            step="10"
                            value={areaRange.max || MAX_AREA_LIMIT}
                            onChange={(e) =>
                              setAreaRange((prev) => ({
                                ...prev,
                                max:
                                  e.target.value === MAX_AREA_LIMIT.toString()
                                    ? ""
                                    : e.target.value,
                              }))
                            }
                            className="w-full h-1 bg-zinc-100 rounded-lg appearance-none cursor-pointer accent-brand-primary"
                          />
                        </div>
                      </div>

                      {/* Features */}
                      <div className="flex flex-col gap-4">
                        <label className="text-[9px] font-mono font-black text-brand-muted uppercase tracking-widest">
                          Comodidades
                        </label>
                        <div className="space-y-2">
                          {availableFeatures.map((feature) => (
                            <button
                              key={feature}
                              onClick={() => {
                                setSelectedFeatures((prev) =>
                                  prev.includes(feature)
                                    ? prev.filter((f) => f !== feature)
                                    : [...prev, feature],
                                );
                              }}
                              className="w-full flex items-center justify-between p-3 border border-zinc-200 bg-white group hover:border-brand-primary transition-colors"
                            >
                              <span
                                className={`text-[8px] font-black uppercase tracking-widest ${selectedFeatures.includes(feature) ? "text-brand-dark" : "text-zinc-400"}`}
                              >
                                {feature}
                              </span>
                              <div
                                className={`w-4 h-4 border-2 flex items-center justify-center transition-colors ${selectedFeatures.includes(feature) ? "bg-brand-primary border-brand-primary" : "border-zinc-200"}`}
                              >
                                {selectedFeatures.includes(feature) && (
                                  <CheckCircle2 className="w-3 h-3 text-brand-dark" />
                                )}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Trust Badge and Ad */}
                  <div className="bg-brand-primary p-12 rounded-sm text-brand-dark shadow-2xl relative overflow-hidden group">
                    <Building2 className="absolute -bottom-10 -right-10 w-40 h-40 opacity-10 group-hover:scale-110 transition-transform" />
                    <div className="relative z-10">
                      <h4 className="font-display font-black text-3xl uppercase tracking-tight leading-none mb-4">
                        Construímos O Teu Sonho
                      </h4>
                      <p className="font-bold text-xs uppercase tracking-widest mb-8 opacity-70">
                        Ainda não encontrou o que procura? Construímos de raiz.
                      </p>
                      <button
                        onClick={onBack}
                        className="flex items-center gap-4 text-xs font-black uppercase tracking-[0.2em] group"
                      >
                        Contactar Engenharia{" "}
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-2 transition-transform" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              </aside>
            </div>
          </div>
        </motion.div>

        {/* Property Detail Modal Overlay */}
        <AnimatePresence>
          {selectedProperty && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[150] bg-white overflow-y-auto"
            >
              {/* Floating Close Button */}
              <div className="fixed top-4 right-4 md:top-8 md:right-8 z-[160]">
                <button
                  onClick={() => {
                    setSelectedProperty(null);
                    setCurrentImageIndex(0);
                  }}
                  className="p-3 md:p-5 bg-brand-dark text-white rounded-full hover:bg-brand-primary transition-all group shadow-2xl border-2 border-white/10"
                >
                  <X className="w-6 h-6 md:w-10 md:h-10 group-hover:rotate-90 transition-transform" />
                </button>
              </div>

              <div className="max-w-7xl mx-auto px-4 md:px-6 py-20 md:py-32 relative">
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12"
                >
                  {/* Header / Breadcrumbs */}
                  <div className="lg:col-span-12">
                    <nav className="flex items-center flex-wrap gap-2 md:gap-4 text-[9px] md:text-[10px] uppercase tracking-[0.2em] font-black text-zinc-400 mb-8 md:mb-12">
                      <button
                        onClick={() => {
                          setSelectedProperty(null);
                          setCurrentImageIndex(0);
                        }}
                        className="hover:text-brand-primary transition-colors text-brand-primary font-black"
                      >
                        Imóveis
                      </button>
                      <ChevronRight className="w-3 h-3" />
                      <span className="text-zinc-600">
                        {selectedProperty.location.split(",")[0]}
                      </span>
                      <ChevronRight className="w-3 h-3" />
                      <span className="text-brand-primary font-black">
                        {selectedProperty.title}
                      </span>
                    </nav>
                  </div>

                  {/* Main Visuals & Content */}
                  <div className="lg:col-span-8">
                    {selectedProperty.videoUrl && (
                      <div className="flex gap-2 mb-4">
                        <button
                          onClick={() => setViewingVideo(false)}
                          className={`px-4 py-2 text-[9px] font-black uppercase tracking-wider rounded-sm transition-all shadow-md cursor-pointer ${!viewingVideo ? "bg-brand-primary text-brand-dark font-black" : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50"}`}
                        >
                          Galeria de Fotos ({selectedProperty.images?.length || 0})
                        </button>
                        <button
                          onClick={() => setViewingVideo(true)}
                          className={`px-4 py-2 text-[9px] font-black uppercase tracking-wider rounded-sm transition-all shadow-md cursor-pointer ${viewingVideo ? "bg-brand-primary text-brand-dark font-black" : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50"}`}
                        >
                          Vídeo de Apresentação
                        </button>
                      </div>
                    )}

                    <div className="relative aspect-video lg:aspect-[16/9] rounded-sm overflow-hidden bg-zinc-100 group shadow-2xl border-2 border-brand-dark">
                      {viewingVideo ? (
                        <div className="w-full h-full bg-zinc-950 flex items-center justify-center p-4">
                          <video
                            src={selectedProperty.videoUrl}
                            controls
                            autoPlay
                            className="max-w-full max-h-full object-contain rounded-sm"
                          />
                        </div>
                      ) : (
                        <>
                          <AnimatePresence mode="wait">
                            <motion.img
                              key={selectedProperty.images[currentImageIndex]}
                              src={selectedProperty.images[currentImageIndex]}
                              onError={handleImageError}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.25 }}
                              className="absolute w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </AnimatePresence>

                          {/* Visual Controls */}
                          <button
                            onClick={prevImage}
                            className="absolute left-2 md:left-6 top-1/2 -translate-y-1/2 bg-white/10 backdrop-blur-md p-2 md:p-4 rounded-full text-white hover:bg-brand-primary transition-all border border-white/20"
                          >
                            <ChevronLeft className="w-4 h-4 md:w-6 md:h-6" />
                          </button>
                          <button
                            onClick={nextImage}
                            className="absolute right-2 md:right-6 top-1/2 -translate-y-1/2 bg-white/10 backdrop-blur-md p-2 md:p-4 rounded-full text-white hover:bg-brand-primary transition-all border border-white/20"
                          >
                            <ChevronRight className="w-4 h-4 md:w-6 md:h-6" />
                          </button>

                          {/* Counter */}
                          <div className="absolute bottom-4 md:bottom-10 left-1/2 -translate-x-1/2 flex gap-1 md:gap-2">
                            {selectedProperty.images.map((_, i) => (
                              <div
                                key={i}
                                className={`h-1 md:h-1.5 transition-all duration-300 rounded-full ${i === currentImageIndex ? "w-6 md:w-10 bg-brand-primary" : "w-2 md:w-4 bg-white/30"}`}
                              />
                            ))}
                          </div>
                        </>
                      )}
                    </div>

                    {/* Thumbnails */}
                    <div className="grid grid-cols-4 gap-4 mt-6">
                      {selectedProperty.images.map((img, i) => (
                        <button
                          key={i}
                          onClick={() => setCurrentImageIndex(i)}
                          className={`aspect-video rounded-sm overflow-hidden border-2 transition-all ${i === currentImageIndex ? "border-brand-primary" : "border-transparent opacity-60 hover:opacity-100"}`}
                        >
                          <img
                            src={img}
                            onError={handleImageError}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </button>
                      ))}
                    </div>

                    {/* Description Section */}
                    <div className="mt-8 md:mt-16 bg-zinc-50 p-6 md:p-12 rounded-sm border-l-8 border-brand-dark">
                      <h3 className="font-display text-2xl md:text-3xl font-black text-brand-dark uppercase tracking-tight mb-6 md:mb-8">
                        Memória Descritiva
                      </h3>
                      <p className="text-brand-muted text-sm md:text-lg leading-relaxed mb-8 md:mb-12">
                        {selectedProperty.description}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8">
                        {selectedProperty.features.map((feature) => (
                          <div
                            key={feature}
                            className="flex items-center gap-3"
                          >
                            <div className="w-5 h-5 md:w-6 md:h-6 rounded-full bg-brand-primary/10 flex items-center justify-center shrink-0">
                              <CheckCircle2 className="w-3 md:w-3.5 h-3 md:h-3.5 text-brand-primary" />
                            </div>
                            <span className="text-[10px] md:text-[11px] font-black uppercase text-brand-dark tracking-wider">
                              {feature}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Sidebar Specs & Action */}
                  <div className="lg:col-span-4 space-y-8">
                    <div className="bg-brand-dark text-white p-8 md:p-12 rounded-sm shadow-3xl lg:sticky lg:top-32">
                      <span className="text-brand-primary text-[9px] md:text-[10px] font-mono uppercase tracking-[0.5em] mb-4 md:mb-6 block font-black border-b border-white/10 pb-4">
                        Oferta Imobiliária
                      </span>
                      <h1 className="font-display text-3xl md:text-5xl font-black uppercase leading-tight md:leading-none tracking-tight mb-4">
                        {selectedProperty.title}
                      </h1>
                      <p className="text-white/40 mb-8 md:mb-12 flex items-center gap-2 font-mono text-[10px] md:text-xs uppercase tracking-widest leading-relaxed">
                        <MapPin className="w-4 h-4 text-brand-primary shrink-0" />{" "}
                        {selectedProperty.location}
                      </p>

                      <div className="grid grid-cols-2 gap-y-8 md:gap-y-10 gap-x-4 md:gap-x-6 mb-10 md:mb-16">
                        <div className="flex flex-col gap-1">
                          <span className="text-[8px] md:text-[9px] uppercase tracking-widest text-white/30 font-bold">
                            Residências
                          </span>
                          <div className="flex items-center gap-2">
                            <BedDouble className="w-4 h-4 text-brand-primary" />
                            <span className="text-lg md:text-xl font-black whitespace-nowrap">
                              {selectedProperty.bedrooms} Quartos
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-[8px] md:text-[9px] uppercase tracking-widest text-white/30 font-bold">
                            Banheiros
                          </span>
                          <div className="flex items-center gap-2">
                            <Bath className="w-4 h-4 text-brand-primary" />
                            <span className="text-lg md:text-xl font-black whitespace-nowrap">
                              {selectedProperty.bathrooms} WC
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-[8px] md:text-[9px] uppercase tracking-widest text-white/30 font-bold">
                            Área Total
                          </span>
                          <div className="flex items-center gap-2">
                            <Maximize2 className="w-4 h-4 text-brand-primary" />
                            <span className="text-lg md:text-xl font-black whitespace-nowrap">
                              {selectedProperty.area}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-[8px] md:text-[9px] uppercase tracking-widest text-white/30 font-bold">
                            Salas
                          </span>
                          <div className="flex items-center gap-2">
                            <Sofa className="w-4 h-4 text-brand-primary" />
                            <span className="text-lg md:text-xl font-black whitespace-nowrap">
                              {selectedProperty.livingRooms || 0} Salas
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mb-10 md:mb-12">
                        <span className="text-[9px] uppercase tracking-widest text-white/30 font-bold mb-2 block">
                          Preço de Mercado
                        </span>
                        <div className="text-4xl md:text-6xl font-display font-black text-brand-primary">
                          {selectedProperty.price}
                        </div>
                      </div>

                      <div className="space-y-4">
                        {selectedProperty.status === "Vendido" ? (
                          <div className="w-full bg-zinc-800 text-zinc-500 border border-zinc-700 px-8 py-4 md:px-10 md:py-6 rounded-sm font-black uppercase tracking-[0.3em] text-[10px] md:text-[11px] flex items-center justify-center gap-4 cursor-not-allowed">
                            <span>Imóvel Vendido / Indisponível</span>
                          </div>
                        ) : (
                          <button
                            onClick={() => setIsRequestModalOpen(true)}
                            className="w-full bg-brand-primary text-brand-dark px-8 py-4 md:px-10 md:py-6 rounded-sm font-black uppercase tracking-[0.3em] text-[10px] md:text-[11px] shadow-2xl hover:brightness-110 transition-all flex items-center justify-center gap-4 group"
                          >
                            <span>Solicitar Reunião</span>
                            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                          </button>
                        )}
                        <div className="flex items-center justify-center gap-4 text-[9px] font-mono text-white/20 uppercase tracking-[0.2em] pt-4">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Segurança de Transação Verificada
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
