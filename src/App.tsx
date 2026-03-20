import { HashRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import HauptteilnehmerPage from '@/pages/HauptteilnehmerPage';
import AbendprogrammAnmeldungenPage from '@/pages/AbendprogrammAnmeldungenPage';
import Dach2026KonferenzRegistrierungPage from '@/pages/Dach2026KonferenzRegistrierungPage';
import FachprogrammAnmeldungenPage from '@/pages/FachprogrammAnmeldungenPage';
import BegleitpersonenPage from '@/pages/BegleitpersonenPage';
import BegleitprogrammAnmeldungenPage from '@/pages/BegleitprogrammAnmeldungenPage';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardOverview />} />
          <Route path="hauptteilnehmer" element={<HauptteilnehmerPage />} />
          <Route path="abendprogramm-anmeldungen" element={<AbendprogrammAnmeldungenPage />} />
          <Route path="dach-2026-konferenz-registrierung" element={<Dach2026KonferenzRegistrierungPage />} />
          <Route path="fachprogramm-anmeldungen" element={<FachprogrammAnmeldungenPage />} />
          <Route path="begleitpersonen" element={<BegleitpersonenPage />} />
          <Route path="begleitprogramm-anmeldungen" element={<BegleitprogrammAnmeldungenPage />} />
          <Route path="admin" element={<AdminPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}