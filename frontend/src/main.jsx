import axios from 'axios';

// Toate apelurile axios vor fi direcționate automat către serverul Express intern
axios.defaults.baseURL = 'http://localhost:5000';

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
