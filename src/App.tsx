import { useCallback, useState } from 'react';
import { LogisticsProvider, useLogistics } from './context/LogisticsContext';
import type { Contact, CreateOrderPrefill, Order, PageId } from './types/logistics';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { ToastContainer, type ToastItem } from './components/common/ToastContainer';
import { WaybillPrintModal } from './components/common/WaybillPrintModal';
import { ConfirmDialog } from './components/common/ConfirmDialog';

import { DashboardPage } from './pages/DashboardPage';
import { OrdersPage } from './pages/OrdersPage';
import { CreateOrderPage } from './pages/CreateOrderPage';
import { TrackingPage } from './pages/TrackingPage';
import { LookupPage } from './pages/LookupPage';
import { ContactsPage } from './pages/ContactsPage';
import { DriversPage } from './pages/DriversPage';
import { VehiclesPage } from './pages/VehiclesPage';
import { WarehousesPage } from './pages/WarehousesPage';
import { CalculatorPage } from './pages/CalculatorPage';
import { AnalyticsPage } from './pages/AnalyticsPage';

function AppShell() {
  const {
    dashboard,
    notifications,
    clearNotifications,
    exportBackupJson,
    importBackupJson,
    resetDemoData,
  } = useLogistics();

  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const [printOrder, setPrintOrder] = useState<Order | null>(null);
  const [orderPrefill, setOrderPrefill] = useState<CreateOrderPrefill | null>(null);
  const [lookupInitialQuery, setLookupInitialQuery] = useState('');
  const [focusOrderId, setFocusOrderId] = useState<number | null>(null);
  const [selectedOrderIdForModal, setSelectedOrderIdForModal] = useState<number | null>(null);

  const pushToast = useCallback(
    (type: 'success' | 'error' | 'info', title: string, message?: string) => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((prev) => [{ id, type, title, message }, ...prev.slice(0, 3)]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  const handleNavigate = (page: PageId) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickSearch = (query: string) => {
    setLookupInitialQuery(query);
    handleNavigate('lookup');
  };

  const handleOpenOrderFromDashboard = (order: Order) => {
    setSelectedOrderIdForModal(order.id);
    handleNavigate('orders');
  };

  const handleTrackOrder = (order: Order) => {
    setFocusOrderId(order.id);
    handleNavigate('tracking');
  };

  const handleCreateOrderWithContact = (contact: Contact, asRole: 'sender' | 'receiver') => {
    setOrderPrefill(asRole === 'sender' ? { sender: contact } : { receiver: contact });
    handleNavigate('create-order');
  };

  const handleCreateOrderFromQuote = (prefill: CreateOrderPrefill) => {
    setOrderPrefill(prefill);
    handleNavigate('create-order');
  };

  const handleExportBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `swiftlogix-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    pushToast('success', 'Đã sao lưu dữ liệu JSON', 'Tệp sao lưu đã được tải xuống máy.');
  };

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      importBackupJson(text);
      pushToast('success', 'Khôi phục dữ liệu thành công', `Đã nhập từ tệp ${file.name}.`);
    } catch (err) {
      pushToast('error', 'Không thể khôi phục tệp', (err as Error).message);
    }
  };

  const handleConfirmReset = () => {
    resetDemoData();
    setResetConfirmOpen(false);
    pushToast('info', 'Đã khôi phục dữ liệu mẫu', 'Toàn bộ dữ liệu trong localStorage đã được làm mới.');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800">
      <Sidebar
        activePage={activePage}
        onNavigate={handleNavigate}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        activeOrderCount={dashboard.kpis.active_orders + dashboard.kpis.pending_orders}
      />

      <div className="lg:pl-[260px] flex flex-col min-h-screen min-w-0 overflow-x-clip">
        <TopBar
          activePage={activePage}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onQuickSearch={handleQuickSearch}
          onNavigate={handleNavigate}
          notifications={notifications}
          onClearNotifications={clearNotifications}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
          onRequestReset={() => setResetConfirmOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6 pb-24 lg:pb-8 max-w-[1600px] w-full mx-auto">
          {activePage === 'dashboard' && (
            <DashboardPage
              onNavigate={handleNavigate}
              onOpenOrder={handleOpenOrderFromDashboard}
            />
          )}
          {activePage === 'orders' && (
            <OrdersPage
              onNavigate={handleNavigate}
              onPrintOrder={setPrintOrder}
              onToast={pushToast}
              initialSelectedOrderId={selectedOrderIdForModal}
              onClearInitialOrder={() => setSelectedOrderIdForModal(null)}
            />
          )}
          {activePage === 'create-order' && (
            <CreateOrderPage
              prefill={orderPrefill}
              onClearPrefill={() => setOrderPrefill(null)}
              onPrintOrder={setPrintOrder}
              onTrackOrder={handleTrackOrder}
              onToast={pushToast}
            />
          )}
          {activePage === 'tracking' && (
            <TrackingPage
              onPrintOrder={setPrintOrder}
              onToast={pushToast}
              focusOrderId={focusOrderId}
              onClearFocus={() => setFocusOrderId(null)}
            />
          )}
          {activePage === 'lookup' && (
            <LookupPage
              initialQuery={lookupInitialQuery}
              onClearInitialQuery={() => setLookupInitialQuery('')}
              onPrintOrder={setPrintOrder}
            />
          )}
          {activePage === 'contacts' && (
            <ContactsPage
              onCreateOrderWithContact={handleCreateOrderWithContact}
              onToast={pushToast}
            />
          )}
          {activePage === 'drivers' && <DriversPage onToast={pushToast} />}
          {activePage === 'vehicles' && <VehiclesPage onToast={pushToast} />}
          {activePage === 'warehouses' && <WarehousesPage onToast={pushToast} />}
          {activePage === 'calculator' && (
            <CalculatorPage
              onCreateOrderFromQuote={handleCreateOrderFromQuote}
              onToast={pushToast}
            />
          )}
          {activePage === 'analytics' && <AnalyticsPage onToast={pushToast} />}
        </main>
      </div>

      <MobileBottomNav
        activePage={activePage}
        onNavigate={handleNavigate}
        onOpenMenu={() => setMobileMenuOpen(true)}
      />

      <WaybillPrintModal
        order={printOrder}
        open={Boolean(printOrder)}
        onClose={() => setPrintOrder(null)}
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Khôi phục dữ liệu mẫu"
        message="Thao tác này sẽ thay thế toàn bộ dữ liệu hiện tại trong localStorage bằng bộ dữ liệu mẫu ban đầu (26 đơn hàng, 5 kho, 8 xe, 8 tài xế, 12 đối tác). Bạn có muốn tiếp tục?"
        confirmLabel="Khôi phục mẫu"
        onConfirm={handleConfirmReset}
        onCancel={() => setResetConfirmOpen(false)}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}

export function App() {
  return (
    <LogisticsProvider>
      <AppShell />
    </LogisticsProvider>
  );
}

export default App;
