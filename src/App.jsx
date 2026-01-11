import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Outlet } from 'react-router-dom';
import Nav from './components/Nav';
import Footer from './components/Footer';
import Home from './pages/Home';
import Contact from './pages/Contact';
import CategoryPage from './pages/CategoryPage';
import BrandPage from './pages/BrandPage';
import About from './pages/About';
import ProductView from './pages/ProductView';
import AdminApp from './admin/AdminApp';
import LogoSplash from './components/LogoSplash';

const SiteLayout = () => (
  <div className="flex flex-col min-h-screen">
    <Nav />
    <main className="flex-grow">
      <Outlet />
    </main>
    <Footer />
  </div>
);

function App() {
  const [showSplash, setShowSplash] = useState(true);

  const handleSplashComplete = () => {
    setShowSplash(false);
  };

  return (
    <>
      {showSplash && <LogoSplash onComplete={handleSplashComplete} />}
      <Router>
        <Routes>
          <Route path="/admin/*" element={<AdminApp />} />
          <Route element={<SiteLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/category/:category" element={<CategoryPage />} />
            <Route path="/brand/:brand" element={<BrandPage />} />
            <Route path="/:category/:product" element={<ProductView />} />
            <Route path="/contact" element={<Contact />} />
          </Route>
        </Routes>
      </Router>
    </>
  );
}

export default App;