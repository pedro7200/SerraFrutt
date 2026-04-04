/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Plus, 
  Trash2, 
  Save, 
  Download, 
  Upload, 
  ChevronRight, 
  CheckCircle2, 
  Clock, 
  ShoppingBag, 
  ListOrdered, 
  PieChart, 
  Package, 
  Settings,
  Edit2,
  X,
  FileText,
  AlertCircle,
  Users,
  UserPlus,
  Building2,
  Phone,
  Search,
  MessageCircle
} from 'lucide-react';
// import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { cn } from './lib/utils';
import { Sale, SaleItem, PaymentMethod, AppData, RegisteredProduct, RegisteredCustomer } from './types';

const PAYMENT_METHODS: PaymentMethod[] = [
  'Cartão de Crédito',
  'Cartão de Débito',
  'Pix',
  'Dinheiro',
  'A Acertar'
];

const generateId = () => {
  try {
    return crypto.randomUUID();
  } catch (e) {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
  }
};

export default function App() {
  const [activeTab, setActiveTab] = useState<'venda' | 'contas' | 'fechamento' | 'produtos' | 'cadastro_produtos' | 'cadastro_clientes' | 'backup'>('venda');
  const [sales, setSales] = useState<Sale[]>([]);
  const [registeredProducts, setRegisteredProducts] = useState<RegisteredProduct[]>([]);
  const [registeredCustomers, setRegisteredCustomers] = useState<RegisteredCustomer[]>([]);
  const [currentSale, setCurrentSale] = useState<Sale | null>(null);
  const [editingSaleId, setEditingSaleId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Modal for product selection
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [modalTargetSaleId, setModalTargetSaleId] = useState<string | null>(null);
  const [modalTargetItemId, setModalTargetItemId] = useState<string | null>(null);
  
  // Modal for customer selection
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  
  // Search for the catalog tab
  const [catalogSearch, setCatalogSearch] = useState('');
  
  // Search for the customers tab
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerViewMode, setCustomerViewMode] = useState<'all' | 'alphabetical' | 'building'>('all');
  const [selectedBuilding, setSelectedBuilding] = useState<string | null>(null);

  // New states for modals and expanded items
  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<RegisteredProduct | null>(null);
  const [expandedProductId, setExpandedProductId] = useState<string | null>(null);

  const [isCustomerFormOpen, setIsCustomerFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<RegisteredCustomer | null>(null);
  const [expandedCustomerId, setExpandedCustomerId] = useState<string | null>(null);
  const [pixKey, setPixKey] = useState<string>('');
  
  // Receipt ref for generation
  const receiptRef = useRef<HTMLDivElement>(null);

  // Load data from localStorage
  useEffect(() => {
    try {
      const savedData = localStorage.getItem('feira_gestor_data');
      if (savedData) {
        const parsed = JSON.parse(savedData);
        setSales(parsed.sales || []);
      }
      
      const savedProducts = localStorage.getItem('feira_gestor_products');
      if (savedProducts) {
        setRegisteredProducts(JSON.parse(savedProducts));
      }

      const savedCustomers = localStorage.getItem('feira_gestor_customers');
      if (savedCustomers) {
        setRegisteredCustomers(JSON.parse(savedCustomers));
      }

      const savedPixKey = localStorage.getItem('serrafrutt_pix_key');
      if (savedPixKey) {
        setPixKey(savedPixKey);
      }
    } catch (e) {
      console.error("Error loading data", e);
    }
  }, []);

  // Save data to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('feira_gestor_data', JSON.stringify({ sales }));
    } catch (e) {
      console.error("Error saving data", e);
    }
  }, [sales]);

  useEffect(() => {
    try {
      localStorage.setItem('feira_gestor_products', JSON.stringify(registeredProducts));
    } catch (e) {
      console.error("Error saving products", e);
    }
  }, [registeredProducts]);

  useEffect(() => {
    try {
      localStorage.setItem('feira_gestor_customers', JSON.stringify(registeredCustomers));
    } catch (e) {
      console.error("Error saving customers", e);
    }
  }, [registeredCustomers]);

  useEffect(() => {
    try {
      localStorage.setItem('serrafrutt_pix_key', pixKey);
    } catch (e) {
      console.error("Error saving pix key", e);
    }
  }, [pixKey]);

  // Auto-focus logic for new items
  useEffect(() => {
    if (currentSale && currentSale.items.length > 0) {
      const lastItem = currentSale.items[currentSale.items.length - 1];
      // Only focus if it's a completely empty new item
      if (lastItem.productName === '' && lastItem.quantity === 0 && lastItem.unitPrice === 0) {
        const input = document.querySelector(`[data-item-input="${lastItem.id}"]`) as HTMLInputElement;
        if (input) input.focus();
      }
    }
  }, [currentSale?.items.length]);

  // Auto-focus logic for new registered products
  useEffect(() => {
    if (registeredProducts.length > 0) {
      const lastProduct = registeredProducts[registeredProducts.length - 1];
      if (lastProduct.name === '' && lastProduct.price === 0) {
        // We need a small delay because it might be sorting
        setTimeout(() => {
          const input = document.querySelector(`[data-product-input="${lastProduct.id}"]`) as HTMLInputElement;
          if (input) input.focus();
        }, 100);
      }
    }
  }, [registeredProducts.length]);

  const handleOpenSale = () => {
    const newSale: Sale = {
      id: generateId(),
      clientName: '',
      items: [{
        id: generateId(),
        productName: '',
        quantity: 0,
        unit: 'kg',
        unitPrice: 0,
        total: 0,
      }],
      total: 0,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    setCurrentSale(newSale);
  };

  const openProductModal = (saleId: string, itemId: string) => {
    setModalTargetSaleId(saleId);
    setModalTargetItemId(itemId);
    setIsProductModalOpen(true);
  };

  const handleSelectProduct = (product: RegisteredProduct) => {
    if (modalTargetSaleId && modalTargetItemId) {
      updateItem(modalTargetSaleId, modalTargetItemId, {
        productName: product.name,
        unitPrice: product.price,
        unit: product.unit
      });
      
      // Focus the quantity input after selection
      setTimeout(() => {
        const qtyInput = document.querySelector(`[data-item-qty="${modalTargetItemId}"]`) as HTMLInputElement;
        if (qtyInput) qtyInput.focus();
      }, 50);
    }
    setIsProductModalOpen(false);
    setModalTargetSaleId(null);
    setModalTargetItemId(null);
  };

  const handleProductBackup = () => {
    const data = JSON.stringify(registeredProducts, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `produtos-serrafrutt-${format(new Date(), 'yyyy-MM-dd')}.json`;
    link.click();
  };

  const handleProductRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed)) {
          setRegisteredProducts(parsed);
          alert('Produtos restaurados com sucesso!');
        }
      } catch (err) {
        alert('Erro ao restaurar produtos. Arquivo inválido.');
      }
    };
    reader.readAsText(file);
  };

  const addRegisteredProduct = () => {
    setEditingProduct(null);
    setIsProductFormOpen(true);
  };

  const saveRegisteredProduct = (product: Omit<RegisteredProduct, 'id'>) => {
    if (editingProduct) {
      setRegisteredProducts(registeredProducts.map(p => p.id === editingProduct.id ? { ...p, ...product } : p));
    } else {
      const newProduct: RegisteredProduct = {
        id: generateId(),
        ...product
      };
      setRegisteredProducts([...registeredProducts, newProduct]);
    }
    setIsProductFormOpen(false);
    setEditingProduct(null);
  };

  const updateRegisteredProduct = (id: string, updates: Partial<RegisteredProduct>) => {
    setRegisteredProducts(registeredProducts.map(p => p.id === id ? { ...p, ...updates } : p));
  };

  const deleteRegisteredProduct = (id: string) => {
    if (confirm('Excluir este produto permanentemente?')) {
      setRegisteredProducts(registeredProducts.filter(p => p.id !== id));
    }
  };

  const handleCustomerBackup = () => {
    const data = JSON.stringify(registeredCustomers, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `clientes-serrafrutt-${format(new Date(), 'yyyy-MM-dd')}.json`;
    link.click();
  };

  const handleCustomerRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed)) {
          setRegisteredCustomers(parsed);
          alert('Clientes restaurados com sucesso!');
        }
      } catch (err) {
        alert('Erro ao restaurar clientes. Arquivo inválido.');
      }
    };
    reader.readAsText(file);
  };

  const addRegisteredCustomer = () => {
    setEditingCustomer(null);
    setIsCustomerFormOpen(true);
  };

  const saveRegisteredCustomer = (customer: Omit<RegisteredCustomer, 'id'>) => {
    if (editingCustomer) {
      setRegisteredCustomers(registeredCustomers.map(c => c.id === editingCustomer.id ? { ...c, ...customer } : c));
    } else {
      const newCustomer: RegisteredCustomer = {
        id: generateId(),
        ...customer
      };
      setRegisteredCustomers([...registeredCustomers, newCustomer]);
    }
    setIsCustomerFormOpen(false);
    setEditingCustomer(null);
  };

  const updateRegisteredCustomer = (id: string, updates: Partial<RegisteredCustomer>) => {
    setRegisteredCustomers(registeredCustomers.map(c => c.id === id ? { ...c, ...updates } : c));
  };

  const deleteRegisteredCustomer = (id: string) => {
    if (confirm('Excluir este cliente permanentemente?')) {
      setRegisteredCustomers(registeredCustomers.filter(c => c.id !== id));
    }
  };

  const handleSelectCustomer = (customer: RegisteredCustomer) => {
    if (currentSale) {
      setCurrentSale({ ...currentSale, clientName: customer.name });
    }
    setIsCustomerModalOpen(false);
  };

  const sortedAndFilteredCatalog = useMemo(() => {
    return registeredProducts
      .filter(p => p.name.toLowerCase().includes(catalogSearch.toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [registeredProducts, catalogSearch]);

  const sortedAndFilteredCustomers = useMemo(() => {
    let filtered = registeredCustomers.filter(c => {
      const searchLower = customerSearch.toLowerCase();
      return (
        c.name.toLowerCase().includes(searchLower) ||
        c.associatedNames.some(name => name.toLowerCase().includes(searchLower)) ||
        c.buildingName.toLowerCase().includes(searchLower) ||
        c.phone.includes(customerSearch)
      );
    });

    if (customerViewMode === 'alphabetical') {
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    }

    if (customerViewMode === 'building' && selectedBuilding) {
      return filtered.filter(c => c.buildingName === selectedBuilding);
    }

    return filtered;
  }, [registeredCustomers, customerSearch, customerViewMode, selectedBuilding]);

  const buildings = useMemo(() => {
    const uniqueBuildings = Array.from(new Set(registeredCustomers.map(c => c.buildingName).filter(Boolean)));
    return uniqueBuildings.sort();
  }, [registeredCustomers]);

  const addItemToSale = (saleId: string) => {
    const newItem: SaleItem = {
      id: generateId(),
      productName: '',
      quantity: 0,
      unit: 'kg',
      unitPrice: 0,
      total: 0,
    };

    const updateSaleObject = (s: Sale): Sale => ({
      ...s,
      items: [...s.items, newItem]
    });

    if (currentSale && currentSale.id === saleId) {
      setCurrentSale(prev => prev ? updateSaleObject(prev) : null);
    }
    
    setSales(prev => prev.map(s => s.id === saleId ? updateSaleObject(s) : s));
  };

  const updateItem = (saleId: string, itemId: string, updates: Partial<SaleItem>) => {
    const updateSaleObject = (s: Sale): Sale => {
      const updatedItems = s.items.map(item => {
        if (item.id === itemId) {
          const newItem = { ...item, ...updates };
          newItem.total = newItem.quantity * newItem.unitPrice;
          return newItem;
        }
        return item;
      });
      const total = updatedItems.reduce((acc, item) => acc + item.total, 0);
      return { ...s, items: updatedItems, total };
    };

    if (currentSale && currentSale.id === saleId) {
      setCurrentSale(prev => prev ? updateSaleObject(prev) : null);
    }
    
    setSales(prev => prev.map(s => s.id === saleId ? updateSaleObject(s) : s));
  };

  const removeItem = (saleId: string, itemId: string) => {
    if (!confirm('Excluir este item?')) return;
    
    const updateSaleObject = (s: Sale): Sale => {
      const updatedItems = s.items.filter(item => item.id !== itemId);
      const total = updatedItems.reduce((acc, item) => acc + item.total, 0);
      return { ...s, items: updatedItems, total };
    };

    if (currentSale && currentSale.id === saleId) {
      setCurrentSale(prev => prev ? updateSaleObject(prev) : null);
    }
    
    setSales(prev => prev.map(s => s.id === saleId ? updateSaleObject(s) : s));
  };

  const closeSale = async (method: PaymentMethod) => {
    if (!currentSale) return;
    
    const finalizedSale: Sale = {
      ...currentSale,
      paymentMethod: method,
      status: 'closed',
      closedAt: new Date().toISOString(),
    };
    
    setSales(prev => [...prev, finalizedSale]);
    setCurrentSale(null);
  };

  const deleteSale = (saleId: string) => {
    if (confirm('Tem certeza que deseja excluir esta venda permanentemente?')) {
        setSales(prev => prev.filter(s => s.id !== saleId));
        if (editingSaleId === saleId) setEditingSaleId(null);
    }
  };

  const cancelCurrentSale = () => {
    if (!currentSale) return;
    if (confirm('Cancelar e descartar a venda atual? Os itens não salvos serão perdidos.')) {
      setCurrentSale(null);
    }
  }

  const clearAllData = () => {
    if(confirm('Deseja baixar o resumo das vendas antes de apagar tudo?')) {
      try {
        downloadDailySummary();
      } catch (e) {
        console.error(e);
      }
    }
    
    if(confirm('TEM CERTEZA? Isso apagará TODAS as vendas do dia e resetará o aplicativo. Esta ação não pode ser desfeita.')) {
      localStorage.removeItem('feira_gestor_data');
      setSales([]);
      setCurrentSale(null);
      setEditingSaleId(null);
      alert('Todos os dados foram apagados. O sistema será reiniciado.');
      window.location.reload();
    }
  };

  const generateReceiptPDF = (sale: Sale) => {
    const doc = new jsPDF();

    // Header
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('SerraFrutt', 105, 20, { align: 'center' });
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('COMPROVANTE DE VENDA', 105, 28, { align: 'center' });
    
    const dateStr = format(new Date(sale.closedAt || sale.createdAt), "dd/MM/yyyy HH:mm");
    doc.text(`DATA: ${dateStr}`, 105, 35, { align: 'center' });
    
    doc.line(20, 40, 190, 40);

    // Client
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(`CLIENTE: ${sale.clientName || 'CONSUMIDOR'}`, 20, 50);

    // Table
    const tableData = sale.items.map(item => [
      item.productName || 'ITEM',
      `${item.quantity} ${item.unit}`,
      `R$ ${item.unitPrice.toFixed(2)}`,
      `R$ ${item.total.toFixed(2)}`
    ]);

    autoTable(doc, {
      startY: 55,
      head: [['PRODUTO', 'QTD', 'VALOR UNIT.', 'TOTAL']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: [16, 185, 129] }, // Emerald-600
      margin: { left: 20, right: 20 },
    });

    const finalY = ((doc as any).lastAutoTable?.finalY || 150) + 10;

    // Footer
    doc.line(20, finalY, 190, finalY);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('TOTAL GERAL:', 20, finalY + 10);
    doc.text(`R$ ${sale.total.toFixed(2)}`, 190, finalY + 10, { align: 'right' });

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('FORMA DE PAGAMENTO:', 20, finalY + 18);
    doc.text(sale.paymentMethod?.toUpperCase() || '-', 190, finalY + 18, { align: 'right' });

    doc.setFontSize(8);
    doc.text('Obrigado pela preferência!', 105, finalY + 30, { align: 'center' });

    if (pixKey) {
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text('CHAVE PIX:', 105, finalY + 40, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.text(pixKey, 105, finalY + 46, { align: 'center' });
    }

    return doc;
  };

  const shareViaWhatsApp = async (sale: Sale) => {
    const customer = registeredCustomers.find(c => c.name === sale.clientName);
    const phone = customer?.phone?.replace(/\D/g, '') || '';
    
    try {
      const doc = generateReceiptPDF(sale);
      const blob = doc.output('blob');
      const fileName = `nota-${sale.clientName || 'cliente'}-${format(new Date(sale.closedAt || sale.createdAt), 'yyyy-MM-dd-HHmm')}.pdf`;
      const file = new File([blob], fileName, { type: 'application/pdf' });

      // Try Web Share API first (best for mobile)
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Nota de Venda - SerraFrutt',
          text: `Segue a nota da compra de ${sale.clientName || 'cliente'}.`,
        });
      } else {
        // Fallback: Download and open WhatsApp
        doc.save(fileName);
        const message = encodeURIComponent(`Olá, segue a nota da sua compra na SerraFrutt (arquivo PDF baixado).`);
        const whatsappUrl = `https://wa.me/55${phone}?text=${message}`;
        window.open(whatsappUrl, '_blank');
      }
    } catch (error) {
      console.error('Erro ao compartilhar:', error);
      // Last resort fallback
      const message = encodeURIComponent(`Olá, segue a nota da sua compra na SerraFrutt.`);
      const whatsappUrl = `https://wa.me/55${phone}?text=${message}`;
      window.open(whatsappUrl, '_blank');
    }
  };

  const downloadReceipt = async (sale: Sale) => {
    try {
      const doc = generateReceiptPDF(sale);
      const fileName = `nota-${sale.clientName || 'cliente'}-${format(new Date(sale.closedAt || sale.createdAt), 'yyyy-MM-dd-HHmm')}.pdf`;
      doc.save(fileName);
    } catch (err) {
      console.error('Error generating PDF', err);
      alert('Erro ao gerar PDF da nota.');
    }
  };

  const downloadDailySummary = () => {
    if (sales.length === 0) {
      alert('Nenhuma venda para gerar resumo.');
      return;
    }

    try {
      const doc = new jsPDF();
      const today = format(new Date(), "dd/MM/yyyy");

      doc.setFontSize(22);
      doc.setFont('helvetica', 'bold');
      doc.text('SerraFrutt', 105, 20, { align: 'center' });
      
      doc.setFontSize(14);
      doc.text('RESUMO DETALHADO DAS VENDAS', 105, 30, { align: 'center' });
      
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`DATA: ${today}`, 105, 38, { align: 'center' });
      
      doc.line(20, 42, 190, 42);

      let currentY = 50;

      sales.forEach((sale, index) => {
        // Check for page break
        if (currentY > 250) {
          doc.addPage();
          currentY = 20;
        }

        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        const saleTime = format(new Date(sale.closedAt || sale.createdAt), "HH:mm");
        doc.text(`${index + 1}. CLIENTE: ${sale.clientName || 'CONSUMIDOR'} (${saleTime})`, 20, currentY);
        currentY += 6;

        const itemRows = sale.items.map(item => [
          item.productName || 'Produto',
          `${item.quantity} ${item.unit}`,
          `R$ ${item.unitPrice.toFixed(2)}`,
          `R$ ${item.total.toFixed(2)}`
        ]);

        autoTable(doc, {
          startY: currentY,
          head: [['PRODUTO', 'QTD', 'UNIT.', 'TOTAL']],
          body: itemRows,
          theme: 'grid',
          styles: { fontSize: 8 },
          headStyles: { fillColor: [16, 185, 129] },
          margin: { left: 25, right: 25 },
        });

        currentY = (doc as any).lastAutoTable.finalY + 5;
        
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text(`SUBTOTAL: R$ ${sale.total.toFixed(2)} - PAGAMENTO: ${sale.paymentMethod}`, 190, currentY, { align: 'right' });
        
        currentY += 12;
      });

      // Grand Total
      if (currentY > 270) {
        doc.addPage();
        currentY = 20;
      }
      
      const totalDay = sales.reduce((acc, sale) => acc + sale.total, 0);
      doc.line(20, currentY, 190, currentY);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text('TOTAL GERAL DO DIA:', 20, currentY + 10);
      doc.text(`R$ ${totalDay.toFixed(2)}`, 190, currentY + 10, { align: 'right' });

      doc.save(`resumo-detalhado-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
    } catch (err) {
      console.error('Error generating daily summary PDF', err);
      alert('Erro ao gerar PDF do resumo detalhado.');
    }
  };

  const handleBackup = () => {
    const data = JSON.stringify({ sales, pixKey });
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `backup-feira-${format(new Date(), 'yyyy-MM-dd')}.json`;
    link.href = url;
    link.click();
  };

  const handleRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.sales) {
          setSales(parsed.sales);
          if (parsed.pixKey) {
            setPixKey(parsed.pixKey);
          }
          alert('Backup restaurado com sucesso!');
        }
      } catch (err) {
        alert('Erro ao restaurar backup. Arquivo inválido.');
      }
    };
    reader.readAsText(file);
  };

  const stats = useMemo(() => {
    const totalsByMethod = PAYMENT_METHODS.reduce((acc, method) => {
      acc[method] = sales
        .filter(s => s.paymentMethod === method && s.status === 'closed')
        .reduce((sum, s) => sum + s.total, 0);
      return acc;
    }, {} as Record<PaymentMethod, number>);

    const totalReceived = Object.entries(totalsByMethod)
      .filter(([method]) => method !== 'A Acertar')
      .reduce((sum, [_, val]) => sum + val, 0);
    
    const totalToSettle = totalsByMethod['A Acertar'] || 0;
    const grandTotal = totalReceived + totalToSettle;

    return { totalsByMethod, totalReceived, totalToSettle, grandTotal };
  }, [sales]);

  const productStats = useMemo(() => {
    const stats: Record<string, { weight: number, unit: number, total: number }> = {};
    sales.filter(s => s.status === 'closed').forEach(sale => {
      sale.items.forEach(item => {
        const name = item.productName || 'Sem Nome';
        if (!stats[name]) stats[name] = { weight: 0, unit: 0, total: 0 };
        if (item.unit === 'kg') stats[name].weight += item.quantity;
        else stats[name].unit += item.quantity;
        stats[name].total += item.total;
      });
    });
    return Object.entries(stats).sort((a, b) => b[1].total - a[1].total);
  }, [sales]);

  if (error) {
    return <div className="p-10 text-red-500">Erro fatal: {error}</div>;
  }

  return (
    <div className="min-h-screen bg-[#F5F5F0] text-[#141414] font-sans pb-24">
      {/* Header */}
      <header className="bg-white border-b border-[#141414]/10 p-4 sticky top-0 z-10 shadow-sm">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-emerald-600" />
            SerraFrutt
          </h1>
          <div className="text-right">
            <p className="text-xs font-medium text-[#141414]/50 uppercase tracking-widest">
              {format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })}
            </p>
            <p className="text-sm font-mono font-bold">
              {format(new Date(), "HH:mm")}
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4">
        {activeTab === 'venda' && (
          <div className="space-y-6">
            {!currentSale ? (
              <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-dashed border-[#141414]/20">
                <ShoppingBag className="w-16 h-16 text-[#141414]/10 mb-4" />
                <button
                  onClick={handleOpenSale}
                  className="bg-emerald-600 text-white px-8 py-4 rounded-2xl font-bold text-lg shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all active:scale-95 flex items-center gap-2"
                >
                  <Plus className="w-6 h-6" />
                  Abrir Nova Venda
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-3xl shadow-xl border border-[#141414]/5 overflow-hidden">
                <div className="p-6 border-b border-[#141414]/5 bg-emerald-50/50 flex justify-between items-center">
                  <div className="flex-1 relative">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 block mb-1">Nome do Cliente</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Ex: Maria Silva"
                        className="text-xl font-bold bg-transparent border-none focus:ring-0 p-0 w-full placeholder:text-[#141414]/20 cursor-pointer"
                        value={currentSale.clientName}
                        readOnly
                        onClick={() => setIsCustomerModalOpen(true)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            setIsCustomerModalOpen(true);
                          }
                        }}
                        autoFocus
                      />
                      <button
                        onClick={() => {
                          setActiveTab('cadastro_clientes');
                          addRegisteredCustomer();
                        }}
                        className="p-2 hover:bg-emerald-50 text-emerald-600 rounded-xl transition-all"
                        title="Cadastrar Novo Cliente"
                      >
                        <UserPlus className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                  <button 
                    onClick={cancelCurrentSale}
                    className="p-2 hover:bg-red-50 text-red-500 rounded-xl transition-all ml-2"
                    title="Cancelar Venda"
                  >
                    <Trash2 className="w-6 h-6" />
                  </button>
                </div>

                <div className="p-6 space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold text-[#141414]/60 flex items-center gap-2">
                      <ListOrdered className="w-4 h-4" />
                      Itens da Venda
                    </h3>
                    <button
                      onClick={() => addItemToSale(currentSale.id)}
                      className="text-emerald-600 font-bold text-sm flex items-center gap-1 hover:underline"
                    >
                      <Plus className="w-4 h-4" /> Adicionar Item
                    </button>
                  </div>

                  <div className="space-y-3">
                    {currentSale.items.map((item) => (
                      <div key={item.id} className="grid grid-cols-12 gap-3 items-end p-4 bg-[#F9F9F7] rounded-2xl border border-[#141414]/5">
                        <div className="col-span-12 md:col-span-4">
                          <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 block mb-1">Produto</label>
                          <input
                            type="text"
                            placeholder="Nome do produto"
                            className="w-full bg-white border border-[#141414]/10 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none cursor-pointer"
                            value={item.productName}
                            readOnly
                            onClick={() => openProductModal(currentSale.id, item.id)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                openProductModal(currentSale.id, item.id);
                              }
                            }}
                            data-item-input={item.id}
                          />
                        </div>
                        <div className="col-span-4 md:col-span-2">
                          <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 block mb-1">Qtd</label>
                          <input
                            type="number"
                            step="0.001"
                            className="w-full bg-white border border-[#141414]/10 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
                            value={item.quantity || ''}
                            onChange={e => updateItem(currentSale.id, item.id, { quantity: parseFloat(e.target.value) || 0 })}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                addItemToSale(currentSale.id);
                              }
                            }}
                            data-item-qty={item.id}
                          />
                        </div>
                        <div className="col-span-4 md:col-span-2">
                          <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 block mb-1">Unid</label>
                          <select
                            className="w-full bg-white border border-[#141414]/10 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none appearance-none"
                            value={item.unit}
                            onChange={e => updateItem(currentSale.id, item.id, { unit: e.target.value as 'kg' | 'un' })}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                addItemToSale(currentSale.id);
                              }
                            }}
                          >
                            <option value="kg">kg</option>
                            <option value="un">un</option>
                          </select>
                        </div>
                        <div className="col-span-4 md:col-span-2">
                          <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 block mb-1">R$ / Unid</label>
                          <input
                            type="number"
                            step="0.01"
                            className="w-full bg-white border border-[#141414]/10 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
                            value={item.unitPrice || ''}
                            onChange={e => updateItem(currentSale.id, item.id, { unitPrice: parseFloat(e.target.value) || 0 })}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                addItemToSale(currentSale.id);
                              }
                            }}
                          />
                        </div>
                        <div className="col-span-12 md:col-span-2 flex items-center justify-between gap-2">
                          <div className="text-right flex-1">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 block mb-1">Total</label>
                            <p className="font-mono font-bold text-emerald-700">R$ {item.total.toFixed(2)}</p>
                          </div>
                          <button
                            onClick={() => removeItem(currentSale.id, item.id)}
                            className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {currentSale.items.length === 0 && (
                    <p className="text-center py-8 text-[#141414]/30 italic text-sm">Nenhum item adicionado ainda.</p>
                  )}
                </div>

                <div className="p-6 bg-[#141414] text-white">
                  <div className="flex justify-between items-end mb-6">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest opacity-50">Total da Venda</p>
                      <p className="text-4xl font-mono font-bold">R$ {currentSale.total.toFixed(2)}</p>
                    </div>
                    <div className="text-right text-[10px] opacity-50 font-mono">
                      {format(new Date(), "dd/MM/yyyy HH:mm")}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <p className="text-[10px] font-bold uppercase tracking-widest opacity-50">Forma de Pagamento</p>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                      {PAYMENT_METHODS.map(method => (
                        <button
                          key={method}
                          onClick={() => closeSale(method)}
                          disabled={currentSale.items.length === 0}
                          className={cn(
                            "px-3 py-3 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all border border-white/10 hover:bg-white hover:text-[#141414] disabled:opacity-20 disabled:cursor-not-allowed",
                            method === 'A Acertar' ? "border-amber-500/50 text-amber-500 hover:bg-amber-500 hover:text-white" : ""
                          )}
                        >
                          {method}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'contas' && (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-2">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Vendas do Dia</h2>
                <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold">
                  {sales.length} vendas
                </span>
              </div>
              <div className="flex gap-2 w-full md:w-auto">
                <button
                  onClick={downloadDailySummary}
                  className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  Resumo do Dia (PDF)
                </button>
                <button
                  onClick={clearAllData}
                  className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-xl text-xs font-bold hover:bg-red-100 transition-colors border border-red-100"
                >
                  <Trash2 className="w-4 h-4" />
                  Limpar Tudo
                </button>
              </div>
            </div>

            {sales.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-3xl border border-[#141414]/5">
                <Clock className="w-12 h-12 text-[#141414]/10 mx-auto mb-4" />
                <p className="text-[#141414]/40">Nenhuma venda registrada hoje.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {[...sales].reverse().map(sale => (
                  <div key={sale.id} className="bg-white rounded-3xl border border-[#141414]/5 shadow-sm overflow-hidden group">
                    <div className="p-5 flex flex-wrap justify-between items-center gap-4">
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-12 h-12 rounded-2xl flex items-center justify-center",
                          sale.paymentMethod === 'A Acertar' ? "bg-amber-100 text-amber-600" : "bg-emerald-100 text-emerald-600"
                        )}>
                          <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <div>
                          <h4 className="font-bold text-lg">{sale.clientName || 'Cliente sem nome'}</h4>
                          <p className="text-xs text-[#141414]/40 font-mono">
                            {format(new Date(sale.closedAt || sale.createdAt), "HH:mm")} • {sale.paymentMethod}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">Total</p>
                          <p className="text-xl font-mono font-bold">R$ {sale.total.toFixed(2)}</p>
                        </div>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => setEditingSaleId(editingSaleId === sale.id ? null : sale.id)}
                            className="p-2 hover:bg-[#141414]/5 rounded-xl transition-colors"
                            title="Editar Venda"
                          >
                            <Edit2 className="w-5 h-5 text-[#141414]/60" />
                          </button>
                          <button 
                            onClick={() => downloadReceipt(sale)}
                            className="p-2 hover:bg-emerald-50 rounded-xl transition-colors"
                            title="Baixar Nota"
                          >
                            <Download className="w-5 h-5 text-emerald-600" />
                          </button>
                          <button 
                            onClick={() => shareViaWhatsApp(sale)}
                            className="p-2 hover:bg-emerald-50 rounded-xl transition-colors"
                            title="Enviar via WhatsApp"
                          >
                            <MessageCircle className="w-5 h-5 text-emerald-600" />
                          </button>
                          <button 
                            onClick={() => deleteSale(sale.id)}
                            className="flex items-center gap-1 px-3 py-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-colors"
                            title="Excluir Venda"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span className="text-xs font-bold">Excluir</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {editingSaleId === sale.id && (
                      <div className="border-t border-[#141414]/5 bg-[#F9F9F7] overflow-hidden">
                          <div className="p-6 space-y-4">
                            <div className="flex justify-between items-center">
                              <h5 className="text-sm font-bold uppercase tracking-widest text-[#141414]/40">Editar Itens</h5>
                              <button 
                                onClick={() => addItemToSale(sale.id)}
                                className="text-xs font-bold text-emerald-600 flex items-center gap-1"
                              >
                                <Plus className="w-3 h-3" /> Add Item
                              </button>
                            </div>
                            <div className="space-y-2">
                              {sale.items.map(item => (
                                <div key={item.id} className="grid grid-cols-12 gap-2 items-center bg-white p-3 rounded-xl border border-[#141414]/5">
                                  <input
                                    type="text"
                                    className="col-span-4 text-xs font-bold border-none focus:ring-0 p-1 cursor-pointer"
                                    value={item.productName}
                                    readOnly
                                    onClick={() => openProductModal(sale.id, item.id)}
                                    onKeyDown={e => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        openProductModal(sale.id, item.id);
                                      }
                                    }}
                                  />
                                  <input
                                    type="number"
                                    className="col-span-2 text-xs border-none focus:ring-0 p-1 text-center"
                                    value={item.quantity}
                                    onChange={e => updateItem(sale.id, item.id, { quantity: parseFloat(e.target.value) || 0 })}
                                    data-item-qty={item.id}
                                  />
                                  <select
                                    className="col-span-2 text-[10px] border-none focus:ring-0 p-1 bg-transparent"
                                    value={item.unit}
                                    onChange={e => updateItem(sale.id, item.id, { unit: e.target.value as 'kg' | 'un' })}
                                  >
                                    <option value="kg">kg</option>
                                    <option value="un">un</option>
                                  </select>
                                  <input
                                    type="number"
                                    className="col-span-2 text-xs border-none focus:ring-0 p-1 text-right"
                                    value={item.unitPrice}
                                    onChange={e => updateItem(sale.id, item.id, { unitPrice: parseFloat(e.target.value) || 0 })}
                                  />
                                  <button 
                                    onClick={() => removeItem(sale.id, item.id)}
                                    className="col-span-2 flex justify-center text-red-400"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              ))}
                            </div>
                            <div className="flex justify-between items-center pt-4">
                              <div className="flex gap-2">
                                {PAYMENT_METHODS.map(m => (
                                  <button
                                    key={m}
                                    onClick={() => setSales(prev => prev.map(s => s.id === sale.id ? { ...s, paymentMethod: m } : s))}
                                    className={cn(
                                      "px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors",
                                      sale.paymentMethod === m ? "bg-[#141414] text-white border-[#141414]" : "bg-white text-[#141414]/60 border-[#141414]/10"
                                    )}
                                  >
                                    {m}
                                  </button>
                                ))}
                              </div>
                              <button 
                                onClick={() => setEditingSaleId(null)}
                                className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2"
                              >
                                <Save className="w-4 h-4" /> Salvar Alterações
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    
                    <div className="hidden">
                      {/* Hidden receipt div removed as we use jsPDF now */}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'fechamento' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white p-6 rounded-3xl border border-[#141414]/5 shadow-sm">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 mb-1">Total Recebido</p>
                <p className="text-3xl font-mono font-bold text-emerald-600">R$ {stats.totalReceived.toFixed(2)}</p>
              </div>
              <div className="bg-white p-6 rounded-3xl border border-[#141414]/5 shadow-sm">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 mb-1">A Acertar</p>
                <p className="text-3xl font-mono font-bold text-amber-600">R$ {stats.totalToSettle.toFixed(2)}</p>
              </div>
              <div className="bg-[#141414] p-6 rounded-3xl shadow-lg">
                <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-1">Total Geral</p>
                <p className="text-3xl font-mono font-bold text-white">R$ {stats.grandTotal.toFixed(2)}</p>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-[#141414]/5 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-[#141414]/5">
                <h3 className="font-bold flex items-center gap-2">
                  <PieChart className="w-5 h-5 text-emerald-600" />
                  Resumo por Pagamento
                </h3>
              </div>
              <div className="p-6 space-y-4">
                {PAYMENT_METHODS.map(method => (
                  <div key={method} className="flex justify-between items-center">
                    <span className="text-sm font-medium text-[#141414]/60">{method}</span>
                    <div className="flex items-center gap-4 flex-1 max-w-[200px] ml-4">
                      <div className="h-2 bg-[#F5F5F0] rounded-full flex-1 overflow-hidden">
                        <div 
                          style={{ width: `${(stats.totalsByMethod[method] / (stats.grandTotal || 1)) * 100}%` }}
                          className={cn(
                            "h-full rounded-full",
                            method === 'A Acertar' ? "bg-amber-500" : "bg-emerald-500"
                          )}
                        />
                      </div>
                      <span className="text-sm font-mono font-bold min-w-[80px] text-right">
                        R$ {stats.totalsByMethod[method].toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-bold flex items-center gap-2 text-amber-700">
                <AlertCircle className="w-5 h-5" />
                Contas Pendentes (A Acertar)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sales.filter(s => s.paymentMethod === 'A Acertar').map(sale => (
                  <div key={sale.id} className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex justify-between items-center">
                    <div>
                      <p className="font-bold text-amber-900">{sale.clientName || 'Cliente'}</p>
                      <p className="text-xs text-amber-700/60 font-mono">
                        {format(new Date(sale.closedAt || sale.createdAt), "dd/MM HH:mm")}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <p className="font-mono font-bold text-amber-900">R$ {sale.total.toFixed(2)}</p>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => downloadReceipt(sale)}
                          className="p-2 bg-white rounded-xl text-amber-600 shadow-sm hover:shadow-md transition-all"
                          title="Baixar Nota"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => shareViaWhatsApp(sale)}
                          className="p-2 bg-white rounded-xl text-emerald-600 shadow-sm hover:shadow-md transition-all"
                          title="Enviar via WhatsApp"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {sales.filter(s => s.paymentMethod === 'A Acertar').length === 0 && (
                  <p className="text-sm text-[#141414]/40 italic col-span-2 text-center py-8">Nenhuma conta pendente.</p>
                )}
              </div>
            </div>

            <div className="pt-8 border-t border-[#141414]/5">
              <div className="bg-red-50 p-6 rounded-3xl border border-red-100 text-center">
                <h3 className="text-red-700 font-bold mb-2 flex items-center justify-center gap-2">
                  <Trash2 className="w-5 h-5" />
                  Encerrar Dia e Limpar Registros
                </h3>
                <p className="text-red-600/70 text-xs mb-6 max-w-md mx-auto">
                  Use esta opção apenas no final do expediente. Ela apagará todas as vendas e resetará o sistema para o próximo dia.
                </p>
                <button
                  onClick={clearAllData}
                  className="w-full max-w-sm mx-auto bg-red-600 text-white px-8 py-4 rounded-2xl font-bold hover:bg-red-700 transition-all active:scale-95 flex items-center justify-center gap-3 shadow-lg shadow-red-600/20"
                >
                  <Trash2 className="w-5 h-5" />
                  LIMPAR TUDO E REINICIAR
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'produtos' && (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl border border-[#141414]/5 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-[#141414]/5 bg-emerald-50/30">
                <h3 className="font-bold flex items-center gap-2">
                  <Package className="w-5 h-5 text-emerald-600" />
                  Resumo de Produtos Vendidos
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 border-b border-[#141414]/5">
                      <th className="px-6 py-4">Produto</th>
                      <th className="px-6 py-4 text-center">Peso (kg)</th>
                      <th className="px-6 py-4 text-center">Qtd (un)</th>
                      <th className="px-6 py-4 text-right">Total (R$)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#141414]/5">
                    {productStats.map(([name, data]) => (
                      <tr key={name} className="hover:bg-[#F9F9F7] transition-colors">
                        <td className="px-6 py-4 font-bold uppercase text-sm">{name}</td>
                        <td className="px-6 py-4 text-center font-mono text-sm">{data.weight > 0 ? data.weight.toFixed(3) : '-'}</td>
                        <td className="px-6 py-4 text-center font-mono text-sm">{data.unit > 0 ? data.unit : '-'}</td>
                        <td className="px-6 py-4 text-right font-mono font-bold text-emerald-700">R$ {data.total.toFixed(2)}</td>
                      </tr>
                    ))}
                    {productStats.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-6 py-12 text-center text-[#141414]/30 italic">Nenhum produto vendido ainda.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'cadastro_produtos' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Cadastro de Produtos</h2>
                <p className="text-sm text-[#141414]/40">Gerencie seu catálogo de produtos e preços.</p>
              </div>
              <div className="flex flex-wrap gap-2 w-full md:w-auto">
                <div className="relative flex-1 md:w-64">
                  <Package className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#141414]/30" />
                  <input
                    type="text"
                    placeholder="Pesquisar no catálogo..."
                    className="w-full pl-9 pr-4 py-2 bg-white border border-[#141414]/10 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
                    value={catalogSearch}
                    onChange={e => setCatalogSearch(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleProductBackup}
                    className="p-2 bg-white border border-[#141414]/10 rounded-xl text-[#141414]/60 hover:bg-[#F9F9F7] transition-all"
                    title="Backup de Produtos"
                  >
                    <Download className="w-5 h-5" />
                  </button>
                  <label className="p-2 bg-white border border-[#141414]/10 rounded-xl text-[#141414]/60 hover:bg-[#F9F9F7] transition-all cursor-pointer" title="Restaurar Produtos">
                    <Upload className="w-5 h-5" />
                    <input type="file" accept=".json" className="hidden" onChange={handleProductRestore} />
                  </label>
                  <button
                    onClick={addRegisteredProduct}
                    className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all"
                  >
                    <Plus className="w-4 h-4" /> Novo Produto
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sortedAndFilteredCatalog.map((product) => (
                <div 
                  key={product.id} 
                  className="bg-white rounded-3xl border border-[#141414]/5 shadow-sm overflow-hidden transition-all"
                >
                  <button
                    onClick={() => setExpandedProductId(expandedProductId === product.id ? null : product.id)}
                    className="w-full px-6 py-4 flex justify-between items-center hover:bg-[#F9F9F7] transition-colors text-left"
                  >
                    <span className="font-bold text-sm uppercase tracking-tight">{product.name}</span>
                    <ChevronRight className={cn("w-4 h-4 text-[#141414]/20 transition-transform", expandedProductId === product.id && "rotate-90")} />
                  </button>
                  
                  {expandedProductId === product.id && (
                    <div className="px-6 pb-6 pt-2 border-t border-[#141414]/5 space-y-4 bg-[#F9F9F7]/50">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30 mb-1">Preço</p>
                          <p className="font-mono font-bold text-emerald-700">R$ {product.price.toFixed(2)}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30 mb-1">Unidade</p>
                          <p className="text-sm font-medium">{product.unit === 'kg' ? 'Quilo (kg)' : 'Unidade (un)'}</p>
                        </div>
                      </div>
                      <div className="flex gap-2 pt-2">
                        <button
                          onClick={() => {
                            setEditingProduct(product);
                            setIsProductFormOpen(true);
                          }}
                          className="flex-1 bg-white border border-[#141414]/10 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-600 transition-all"
                        >
                          <Edit2 className="w-3 h-3" /> Editar
                        </button>
                        <button
                          onClick={() => deleteRegisteredProduct(product.id)}
                          className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors border border-transparent hover:border-red-100"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {registeredProducts.length === 0 && (
                <div className="col-span-full text-center py-20 bg-white rounded-3xl border border-[#141414]/5">
                  <Package className="w-12 h-12 text-[#141414]/10 mx-auto mb-4" />
                  <p className="text-[#141414]/40">Nenhum produto cadastrado.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'cadastro_clientes' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Cadastro de Clientes</h2>
                <p className="text-sm text-[#141414]/40">Gerencie seus clientes e endereços.</p>
              </div>
              <div className="flex flex-wrap gap-2 w-full md:w-auto">
                <div className="relative flex-1 md:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#141414]/30" />
                  <input
                    type="text"
                    placeholder="Pesquisar cliente..."
                    className="w-full pl-9 pr-4 py-2 bg-white border border-[#141414]/10 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
                    value={customerSearch}
                    onChange={e => setCustomerSearch(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleCustomerBackup}
                    className="p-2 bg-white border border-[#141414]/10 rounded-xl text-[#141414]/60 hover:bg-[#F9F9F7] transition-all"
                    title="Backup de Clientes"
                  >
                    <Download className="w-5 h-5" />
                  </button>
                  <label className="p-2 bg-white border border-[#141414]/10 rounded-xl text-[#141414]/60 hover:bg-[#F9F9F7] transition-all cursor-pointer" title="Restaurar Clientes">
                    <Upload className="w-5 h-5" />
                    <input type="file" accept=".json" className="hidden" onChange={handleCustomerRestore} />
                  </label>
                  <button
                    onClick={addRegisteredCustomer}
                    className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all"
                  >
                    <UserPlus className="w-4 h-4" /> Novo Cliente
                  </button>
                </div>
              </div>
            </div>

            <div className="flex gap-2 p-1 bg-[#141414]/5 rounded-2xl w-fit">
              <button 
                onClick={() => setCustomerViewMode('all')}
                className={cn("px-4 py-2 rounded-xl text-xs font-bold transition-all", customerViewMode === 'all' ? "bg-white shadow-sm text-emerald-600" : "text-[#141414]/40")}
              >
                Todos
              </button>
              <button 
                onClick={() => setCustomerViewMode('alphabetical')}
                className={cn("px-4 py-2 rounded-xl text-xs font-bold transition-all", customerViewMode === 'alphabetical' ? "bg-white shadow-sm text-emerald-600" : "text-[#141414]/40")}
              >
                Ordem Alfabética
              </button>
              <button 
                onClick={() => setCustomerViewMode('building')}
                className={cn("px-4 py-2 rounded-xl text-xs font-bold transition-all", customerViewMode === 'building' ? "bg-white shadow-sm text-emerald-600" : "text-[#141414]/40")}
              >
                Por Prédio
              </button>
            </div>

            {customerViewMode === 'building' && (
              <div className="flex flex-wrap gap-2">
                {buildings.map(building => (
                  <button
                    key={building}
                    onClick={() => setSelectedBuilding(selectedBuilding === building ? null : building)}
                    className={cn(
                      "px-4 py-2 rounded-xl text-xs font-bold border transition-all",
                      selectedBuilding === building 
                        ? "bg-emerald-600 text-white border-emerald-600" 
                        : "bg-white text-[#141414]/60 border-[#141414]/10 hover:border-emerald-600"
                    )}
                  >
                    {building}
                  </button>
                ))}
                {buildings.length === 0 && <p className="text-xs text-[#141414]/30 italic">Nenhum prédio cadastrado.</p>}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sortedAndFilteredCustomers.map(customer => (
                <div 
                  key={customer.id} 
                  className="bg-white rounded-3xl border border-[#141414]/5 shadow-sm overflow-hidden transition-all"
                >
                  <button
                    onClick={() => setExpandedCustomerId(expandedCustomerId === customer.id ? null : customer.id)}
                    className="w-full px-6 py-4 flex justify-between items-center hover:bg-[#F9F9F7] transition-colors text-left"
                  >
                    <span className="font-bold text-sm uppercase tracking-tight">{customer.name}</span>
                    <ChevronRight className={cn("w-4 h-4 text-[#141414]/20 transition-transform", expandedCustomerId === customer.id && "rotate-90")} />
                  </button>
                  
                  {expandedCustomerId === customer.id && (
                    <div className="px-6 pb-6 pt-2 border-t border-[#141414]/5 space-y-4 bg-[#F9F9F7]/50">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30 mb-1">Prédio / Nº</p>
                          <p className="text-sm font-medium">{customer.buildingName || '-'} {customer.buildingNumber && `• ${customer.buildingNumber}`}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30 mb-1">Telefone</p>
                          <p className="text-sm font-medium">{customer.phone || '-'}</p>
                        </div>
                      </div>
                      
                      {customer.associatedNames.length > 0 && (
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30 mb-1">Nomes Associados</p>
                          <div className="flex flex-wrap gap-1">
                            {customer.associatedNames.map((name, idx) => (
                              <span key={idx} className="bg-[#141414]/5 px-2 py-1 rounded-lg text-[10px] font-bold">
                                {name}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex gap-2 pt-2">
                        <button
                          onClick={() => {
                            setEditingCustomer(customer);
                            setIsCustomerFormOpen(true);
                          }}
                          className="flex-1 bg-white border border-[#141414]/10 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-600 transition-all"
                        >
                          <Edit2 className="w-3 h-3" /> Editar
                        </button>
                        <button
                          onClick={() => deleteRegisteredCustomer(customer.id)}
                          className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors border border-transparent hover:border-red-100"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {sortedAndFilteredCustomers.length === 0 && (
                <div className="col-span-full text-center py-20 bg-white rounded-3xl border border-[#141414]/5">
                  <Users className="w-12 h-12 text-[#141414]/10 mx-auto mb-4" />
                  <p className="text-[#141414]/40">Nenhum cliente encontrado.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'backup' && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-[#141414]/5 shadow-sm p-8 text-center">
              <Settings className="w-16 h-16 text-[#141414]/10 mx-auto mb-4" />
              <h3 className="text-xl font-bold mb-2">Configurações e Backup</h3>
              <p className="text-[#141414]/50 text-sm mb-8 max-w-md mx-auto">
                Configure as informações da sua loja e gerencie os backups dos dados.
              </p>

              <div className="max-w-lg mx-auto mb-12 space-y-6">
                <div className="bg-white p-6 rounded-3xl border border-[#141414]/5 shadow-sm space-y-4">
                  <h4 className="font-bold text-sm uppercase tracking-widest text-[#141414]/40 flex items-center gap-2">
                    <PieChart className="w-4 h-4" />
                    Informações de Pagamento
                  </h4>
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 block mb-1">Chave Pix (SerraFrutt)</label>
                    <input
                      type="text"
                      className="w-full bg-[#F9F9F7] border border-[#141414]/10 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none font-bold"
                      value={pixKey}
                      onChange={e => setPixKey(e.target.value)}
                      placeholder="E-mail, CPF, CNPJ ou Celular"
                    />
                    <p className="text-[10px] text-[#141414]/30 mt-1 italic">Esta chave será exibida ao final de cada nota de venda.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={handleBackup}
                  className="flex items-center justify-center gap-3 bg-[#141414] text-white px-6 py-4 rounded-2xl font-bold hover:bg-[#222] transition-all active:scale-95"
                >
                  <Save className="w-5 h-5" />
                  Salvar Backup (.json)
                </button>
                
                <label className="flex items-center justify-center gap-3 bg-white border-2 border-[#141414] text-[#141414] px-6 py-4 rounded-2xl font-bold hover:bg-[#F5F5F0] transition-all active:scale-95 cursor-pointer">
                  <Upload className="w-5 h-5" />
                  Carregar Backup
                  <input type="file" accept=".json" className="hidden" onChange={handleRestore} />
                </label>
              </div>
              </div>

              <div className="mt-12 pt-8 border-t border-[#141414]/5 space-y-6">
                <div className="bg-red-50 p-6 rounded-3xl border border-red-100">
                  <h4 className="text-red-700 font-bold mb-2 flex items-center gap-2">
                    <AlertCircle className="w-5 h-5" />
                    Encerrar Dia de Trabalho
                  </h4>
                  <p className="text-red-600/70 text-xs mb-4">
                    Isso apagará permanentemente todas as vendas, itens e configurações atuais para que você possa iniciar um novo dia com o caixa zerado.
                  </p>
                  <button
                    onClick={clearAllData}
                    className="w-full bg-red-600 text-white px-6 py-4 rounded-2xl font-bold hover:bg-red-700 transition-all active:scale-95 flex items-center justify-center gap-2 shadow-lg shadow-red-600/20"
                  >
                    <Trash2 className="w-5 h-5" />
                    Iniciar Novo Dia (Limpar Tudo)
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#141414]/10 px-4 py-3 z-20 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <NavButton 
            active={activeTab === 'venda'} 
            onClick={() => setActiveTab('venda')} 
            icon={<ShoppingBag className="w-5 h-5" />} 
            label="Venda" 
          />
          <NavButton 
            active={activeTab === 'contas'} 
            onClick={() => setActiveTab('contas')} 
            icon={<ListOrdered className="w-5 h-5" />} 
            label="Contas" 
          />
          <NavButton 
            active={activeTab === 'fechamento'} 
            onClick={() => setActiveTab('fechamento')} 
            icon={<PieChart className="w-5 h-5" />} 
            label="Caixa" 
          />
          <NavButton 
            active={activeTab === 'produtos'} 
            onClick={() => setActiveTab('produtos')} 
            icon={<Package className="w-5 h-5" />} 
            label="Produtos" 
          />
          <NavButton 
            active={activeTab === 'cadastro_produtos'} 
            onClick={() => setActiveTab('cadastro_produtos')} 
            icon={<Package className="w-5 h-5" />} 
            label="Catálogo" 
          />
          <NavButton 
            active={activeTab === 'cadastro_clientes'} 
            onClick={() => setActiveTab('cadastro_clientes')} 
            icon={<Users className="w-5 h-5" />} 
            label="Clientes" 
          />
          <NavButton 
            active={activeTab === 'backup'} 
            onClick={() => setActiveTab('backup')} 
            icon={<Settings className="w-5 h-5" />} 
            label="Ajustes" 
          />
        </div>
      </nav>

      <ProductSelectionModal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        products={registeredProducts}
        onSelect={handleSelectProduct}
        onAddProduct={() => {
          setActiveTab('cadastro_produtos');
          addRegisteredProduct();
        }}
      />

      <CustomerSelectionModal
        isOpen={isCustomerModalOpen}
        onClose={() => setIsCustomerModalOpen(false)}
        customers={registeredCustomers}
        onSelect={handleSelectCustomer}
      />

      <ProductFormModal
        isOpen={isProductFormOpen}
        onClose={() => {
          setIsProductFormOpen(false);
          setEditingProduct(null);
        }}
        onSave={saveRegisteredProduct}
        initialData={editingProduct}
      />

      <CustomerFormModal
        isOpen={isCustomerFormOpen}
        onClose={() => {
          setIsCustomerFormOpen(false);
          setEditingCustomer(null);
        }}
        onSave={saveRegisteredCustomer}
        initialData={editingCustomer}
      />
    </div>
  );
}

function CustomerSelectionModal({ 
  isOpen, 
  onClose, 
  customers, 
  onSelect 
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  customers: RegisteredCustomer[], 
  onSelect: (customer: RegisteredCustomer) => void 
}) {
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredCustomers = useMemo(() => {
    const searchLower = search.toLowerCase();
    return customers
      .filter(c => 
        c.name.toLowerCase().includes(searchLower) ||
        c.associatedNames.some(name => name.toLowerCase().includes(searchLower)) ||
        c.buildingName.toLowerCase().includes(searchLower)
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [customers, search]);

  useEffect(() => {
    if (isOpen) {
      setSearch('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [filteredCustomers]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, filteredCustomers.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredCustomers[selectedIndex]) {
        onSelect(filteredCustomers[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141414]/40 backdrop-blur-sm">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
        <div className="p-4 border-b border-[#141414]/5 flex items-center gap-3">
          <Users className="w-5 h-5 text-emerald-600" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Pesquisar cliente..."
            className="flex-1 bg-transparent border-none focus:ring-0 text-lg font-bold outline-none"
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button onClick={onClose} className="p-2 hover:bg-[#141414]/5 rounded-xl">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {filteredCustomers.map((customer, index) => (
            <button
              key={customer.id}
              onClick={() => onSelect(customer)}
              className={cn(
                "w-full flex justify-between items-center p-4 rounded-2xl transition-all text-left",
                index === selectedIndex ? "bg-emerald-50 text-emerald-700" : "hover:bg-[#F9F9F7]"
              )}
            >
              <div>
                <p className="font-bold">{customer.name}</p>
                <div className="flex items-center gap-2 text-[10px] opacity-60 uppercase tracking-widest">
                  <Building2 className="w-3 h-3" />
                  {customer.buildingName} {customer.buildingNumber && `• Nº ${customer.buildingNumber}`}
                </div>
                {customer.associatedNames.length > 0 && (
                  <p className="text-[10px] opacity-40 mt-1">
                    Também conhecido como: {customer.associatedNames.join(', ')}
                  </p>
                )}
              </div>
              <ChevronRight className="w-4 h-4 opacity-20" />
            </button>
          ))}
          {filteredCustomers.length === 0 && (
            <p className="text-center py-8 text-[#141414]/30 italic">Nenhum cliente encontrado.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function ProductSelectionModal({ 
  isOpen, 
  onClose, 
  products, 
  onSelect,
  onAddProduct
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  products: RegisteredProduct[], 
  onSelect: (product: RegisteredProduct) => void,
  onAddProduct: () => void
}) {
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredProducts = useMemo(() => {
    return products
      .filter(p => p.name.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [products, search]);

  useEffect(() => {
    if (isOpen) {
      setSearch('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [filteredProducts]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, filteredProducts.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredProducts[selectedIndex]) {
        onSelect(filteredProducts[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141414]/40 backdrop-blur-sm">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
        <div className="p-4 border-b border-[#141414]/5 flex items-center gap-3">
          <Package className="w-5 h-5 text-emerald-600" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Pesquisar produto..."
            className="flex-1 bg-transparent border-none focus:ring-0 text-lg font-bold outline-none"
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button onClick={onClose} className="p-2 hover:bg-[#141414]/5 rounded-xl">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {filteredProducts.map((product, index) => (
            <button
              key={product.id}
              onClick={() => onSelect(product)}
              className={cn(
                "w-full flex justify-between items-center p-4 rounded-2xl transition-all text-left",
                index === selectedIndex ? "bg-emerald-50 text-emerald-700" : "hover:bg-[#F9F9F7]"
              )}
            >
              <div>
                <p className="font-bold">{product.name}</p>
                <div className="flex items-center gap-2 text-[10px] opacity-60 uppercase tracking-widest">
                  R$ {product.price.toFixed(2)} / {product.unit}
                </div>
              </div>
              <ChevronRight className="w-4 h-4 opacity-20" />
            </button>
          ))}
          {filteredProducts.length === 0 && (
            <div className="text-center py-12 px-6">
              <p className="text-[#141414]/30 italic mb-4">Nenhum produto encontrado.</p>
              <button
                onClick={() => {
                  onClose();
                  onAddProduct();
                }}
                className="inline-flex items-center gap-2 bg-emerald-600 text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all"
              >
                <Plus className="w-4 h-4" /> Cadastrar Novo Produto
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ProductFormModal({ 
  isOpen, 
  onClose, 
  onSave, 
  initialData 
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  onSave: (product: Omit<RegisteredProduct, 'id'>) => void,
  initialData: RegisteredProduct | null
}) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState(0);
  const [unit, setUnit] = useState<'kg' | 'un'>('kg');

  useEffect(() => {
    if (isOpen) {
      setName(initialData?.name || '');
      setPrice(initialData?.price || 0);
      setUnit(initialData?.unit || 'kg');
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#141414]/60 backdrop-blur-sm">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden">
        <div className="p-6 border-b border-[#141414]/5 flex justify-between items-center bg-emerald-50/50">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <Package className="w-5 h-5 text-emerald-600" />
            {initialData ? 'Editar Produto' : 'Novo Produto'}
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-[#141414]/5 rounded-xl">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 block mb-1">Nome do Produto</label>
            <input
              type="text"
              className="w-full bg-[#F9F9F7] border border-[#141414]/10 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none font-bold"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Ex: Tomate Cereja"
              autoFocus
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 block mb-1">Preço (R$)</label>
              <input
                type="number"
                step="0.01"
                className="w-full bg-[#F9F9F7] border border-[#141414]/10 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none font-mono font-bold"
                value={price || ''}
                onChange={e => setPrice(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 block mb-1">Unidade</label>
              <select
                className="w-full bg-[#F9F9F7] border border-[#141414]/10 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none appearance-none font-bold"
                value={unit}
                onChange={e => setUnit(e.target.value as 'kg' | 'un')}
              >
                <option value="kg">Quilo (kg)</option>
                <option value="un">Unidade (un)</option>
              </select>
            </div>
          </div>
          <button
            onClick={() => onSave({ name, price, unit })}
            disabled={!name}
            className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
          >
            Salvar Produto
          </button>
        </div>
      </div>
    </div>
  );
}

function CustomerFormModal({ 
  isOpen, 
  onClose, 
  onSave, 
  initialData 
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  onSave: (customer: Omit<RegisteredCustomer, 'id'>) => void,
  initialData: RegisteredCustomer | null
}) {
  const [name, setName] = useState('');
  const [buildingName, setBuildingName] = useState('');
  const [buildingNumber, setBuildingNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [associatedNames, setAssociatedNames] = useState<string[]>([]);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName(initialData?.name || '');
      setBuildingName(initialData?.buildingName || '');
      setBuildingNumber(initialData?.buildingNumber || '');
      setPhone(initialData?.phone || '');
      setAssociatedNames(initialData?.associatedNames || []);
      setNewName('');
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#141414]/60 backdrop-blur-sm">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden">
        <div className="p-6 border-b border-[#141414]/5 flex justify-between items-center bg-emerald-50/50">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-600" />
            {initialData ? 'Editar Cliente' : 'Novo Cliente'}
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-[#141414]/5 rounded-xl">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 block mb-1">Nome Principal</label>
            <input
              type="text"
              className="w-full bg-[#F9F9F7] border border-[#141414]/10 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none font-bold"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Ex: Maria Silva"
              autoFocus
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 block mb-1">Prédio</label>
              <input
                type="text"
                className="w-full bg-[#F9F9F7] border border-[#141414]/10 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
                value={buildingName}
                onChange={e => setBuildingName(e.target.value)}
                placeholder="Nome do prédio"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 block mb-1">Número</label>
              <input
                type="text"
                className="w-full bg-[#F9F9F7] border border-[#141414]/10 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
                value={buildingNumber}
                onChange={e => setBuildingNumber(e.target.value)}
                placeholder="Ex: 101"
              />
            </div>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 block mb-1">Telefone</label>
            <input
              type="text"
              className="w-full bg-[#F9F9F7] border border-[#141414]/10 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="(00) 00000-0000"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 block mb-1">Nomes Associados</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {associatedNames.map((n, idx) => (
                <span key={idx} className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-2">
                  {n}
                  <button onClick={() => setAssociatedNames(associatedNames.filter((_, i) => i !== idx))}>
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                className="flex-1 bg-[#F9F9F7] border border-[#141414]/10 rounded-xl px-4 py-2 text-sm outline-none focus:border-emerald-500"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                placeholder="Adicionar apelido..."
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (newName.trim()) {
                      setAssociatedNames([...associatedNames, newName.trim()]);
                      setNewName('');
                    }
                  }
                }}
              />
              <button
                onClick={() => {
                  if (newName.trim()) {
                    setAssociatedNames([...associatedNames, newName.trim()]);
                    setNewName('');
                  }
                }}
                className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </div>
          <button
            onClick={() => onSave({ name, buildingName, buildingNumber, phone, associatedNames })}
            disabled={!name}
            className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
          >
            Salvar Cliente
          </button>
        </div>
      </div>
    </div>
  );
}

function NavButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 px-3 py-1 rounded-xl transition-all",
        active ? "text-emerald-600" : "text-[#141414]/40 hover:text-[#141414]/60"
      )}
    >
      <div className={cn(
        "p-2 rounded-xl transition-all",
        active ? "bg-emerald-50" : "bg-transparent"
      )}>
        {icon}
      </div>
      <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
    </button>
  );
}
