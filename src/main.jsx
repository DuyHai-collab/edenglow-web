import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import './auth.css';
import './auth-enhancements.css';
import './ui-polish.css';
import './booking.css';
import './catalog-reviews.css';
import './support.css';
import './membership.css';
import './staff-services.css';
import './staff-customers.css';
import './favorites-carousel.css';
import './pink-theme.css';
import './staff-schedule-admin.css';

class AppErrorBoundary extends React.Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error('EdenSpa failed to render:', error);
  }

  render() {
    if (this.state.error) {
      return (
        <main style={{ maxWidth: 720, margin: '10vh auto', padding: 24, fontFamily: 'sans-serif', color: '#262523' }}>
          <h1 style={{ color: '#9c3e35' }}>EdenSpa gặp lỗi khi hiển thị</h1>
          <p>Chi tiết lỗi để tiện kiểm tra:</p>
          <pre style={{ whiteSpace: 'pre-wrap', padding: 16, background: '#f5f2ee', borderRadius: 10 }}>
            {String(this.state.error?.stack || this.state.error)}
          </pre>
          <button onClick={() => window.location.reload()}>Tải lại trang</button>
        </main>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppErrorBoundary><App /></AppErrorBoundary>
  </React.StrictMode>,
);
