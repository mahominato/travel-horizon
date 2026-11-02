import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import "@fontsource-variable/literata";
import "@fontsource-variable/manrope";
import "./styles.css";
import { SiteProvider } from "./lib/site.jsx";
import Layout from "./components/Layout.jsx";
import { Spinner } from "./components/ui.jsx";
import Home from "./pages/Home.jsx";
import Tours from "./pages/Tours.jsx";
import Tour from "./pages/Tour.jsx";
import Book from "./pages/Book.jsx";
import BookingView, { BookingLookup } from "./pages/BookingView.jsx";
import Destinations from "./pages/Destinations.jsx";
import Plan from "./pages/Plan.jsx";
import Faq from "./pages/Faq.jsx";
import { About, Contacts, Policy, PhotoCredits } from "./pages/Info.jsx";
import NotFound from "./pages/NotFound.jsx";

const AdminApp = lazy(() => import("./admin/AdminApp.jsx"));

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <SiteProvider>
        <Routes>
          <Route
            path="/admin/*"
            element={
              <Suspense fallback={<Spinner label="…" />}>
                <AdminApp />
              </Suspense>
            }
          />
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="tours" element={<Tours />} />
            <Route path="tours/:slug" element={<Tour />} />
            <Route path="tours/:slug/book" element={<Book />} />
            <Route path="booking" element={<BookingLookup />} />
            <Route path="booking/:ref" element={<BookingView />} />
            <Route path="destinations" element={<Destinations />} />
            <Route path="plan" element={<Plan />} />
            <Route path="about" element={<About />} />
            <Route path="faq" element={<Faq />} />
            <Route path="contacts" element={<Contacts />} />
            <Route path="policies/:key" element={<Policy />} />
            <Route path="photo-credits" element={<PhotoCredits />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </SiteProvider>
    </BrowserRouter>
  </StrictMode>
);
