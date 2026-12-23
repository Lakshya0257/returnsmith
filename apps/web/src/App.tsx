import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Home } from './pages/Home';
import { Workspace } from './pages/Workspace';
import { Portal } from './pages/Portal';
import { ReturnStatus } from './pages/ReturnStatus';

export const App = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/stores/:id" element={<Workspace />} />
      <Route path="/s/:slug" element={<Portal />} />
      <Route path="/s/:slug/returns/:id" element={<ReturnStatus />} />
    </Routes>
  </BrowserRouter>
);
