import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App';

const root = ReactDOM.createRoot(document.getElementById('root'));
// PUBLIC_URL is '/studentportal' when the portal is built into the main site
// (jandjdrivingschool.org/studentportal) and '' for the standalone deployment.
const basename = process.env.PUBLIC_URL || undefined;
root.render(
  <React.StrictMode>
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
