import React, { useState } from 'react';
import { Modal, Box, Typography, TextField, Button, IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import 'dayjs/locale/en-gb';
import { useNavigate } from "react-router-dom";
import MessaggioOperazione from './MessaggioOperazione';

function FormCreaCantiere({ open, onClose, onSubmit }) {
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [formData, setFormData] = useState({ nomeCantiere: '', cliente: '', luogo: '', dataInizio: null, dataFine: null });
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleDateChange = (name, newValue) => {
    setFormData({
      ...formData,
      [name]: newValue ? newValue : null,
    });
  };
  
  const handleSubmit = () => {
    const dataToSubmit = {
      ...formData,
      dataInizio: formData.dataInizio ? formData.dataInizio.format('YYYY-MM-DD') : null,
      dataFine: formData.dataFine ? formData.dataFine.format('YYYY-MM-DD') : null,
    };
    onSubmit(dataToSubmit);
    onClose(); // Chiudi il popup dopo l'invio
    setShowSuccessMessage(true); // Mostra il popup di conferma
  };
  

  const handleCloseSuccessMessage = () => {
    setShowSuccessMessage(false); // Chiudi il MessaggioOperazione
    navigate("/ElencoCantieri"); // Naviga alla pagina desiderata
  };

  return (
    <div>
      <Modal open={open} onClose={onClose}>
        <Box sx={styles.modal}>
          <Box sx={styles.header}>
            <Typography variant="h5" style={styles.title}>Creazione Nuovo Cantiere</Typography>
            <IconButton onClick={onClose} style={styles.closeButton}>
              <CloseIcon color="error" fontSize="inherit" />
            </IconButton>
          </Box>
          <Box sx={styles.form}>
            <Typography variant="subtitle1" style={styles.subtitle}>Nome Cantiere</Typography>
            <TextField style={styles.textField} size="small"
              label="Nome Cantiere"
              name="nomeCantiere"
              value={formData.nomeCantiere}
              onChange={handleChange}
            />
            <Typography variant="subtitle1" style={styles.subtitle}>Cliente</Typography>
            <TextField style={styles.textField} size="small"
              label="Cliente"
              name="cliente"
              value={formData.cliente}
              onChange={handleChange}
              variant="outlined"
            />
            <Typography variant="subtitle1" style={styles.subtitle}>Luogo</Typography>
            <TextField style={styles.textField} size="small"
              label="Luogo"
              name="luogo"
              value={formData.luogo}
              onChange={handleChange}
            />

            <Box sx={styles.dateFields}>
              {/* Data Inizio */}
              <div style={styles.dateWrapper}>
                <Typography variant="subtitle1" style={styles.subtitle}>Data Inizio Cantiere</Typography>
                <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en-gb" >
                  <DatePicker
                    inputFormat="DD-MM-YYYY"
                    label="Data Inizio"
                    value={formData.dataInizio}
                    onChange={(newValue) => handleDateChange('dataInizio', newValue)}
                    renderInput={(params) => <TextField {...params} />}
                  />
                </LocalizationProvider>
              </div>

              {/* Data Fine */}
              <div style={styles.dateWrapper}>
                <Typography variant="subtitle1" style={styles.subtitle}>Data Prevista Fine Cantiere</Typography>
                <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en-gb">
                  <DatePicker
                    inputFormat="DD-MM-YYYY"
                    label="Data Fine"
                    value={formData.dataFine}
                    onChange={(newValue) => handleDateChange('dataFine', newValue)}
                    renderInput={(params) => <TextField {...params} />}
                  />
                </LocalizationProvider>
              </div>
            </Box>
            <Button variant="contained" color="success" onClick={handleSubmit} style={styles.button} >
              CREA
            </Button>
          </Box>
        </Box>
      </Modal>
      <div>
        {showSuccessMessage && (
          <MessaggioOperazione
            onClose={handleCloseSuccessMessage}
            testo="Cantiere Creato"
          />
        )}
      </div>
    </div>
  );
}


/** @type {Record<string, import('react').CSSProperties>} */
const styles = {
  modal: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: "800px",
    bgcolor: 'background.paper',
    borderRadius: '8px',
    boxShadow: 24,
    p: 4,
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    mb: 2,
  },
  form: {
    flex:"2",
    flexDirection: 'column',
    gap: 2,
  },
  textField: {
    marginBottom: '15px',
    width: '100%',
    maxWidth: '450px',
  },
  title: {
    marginTop: '-10px',
    fontSize: '30px',
    fontWeight: 'bold',
    color: 'black',
  },
  subtitle: {
    fontSize: '14px',
    color: 'black',
    marginBottom: '10px',
  },
  closeButton: {
    position: "absolute", // Posiziona la "X" in alto a destra
    top: "10px",
    right: "10px",
    color: "red",
    fontSize: "40px",
    outline:"none",
  },
  dateFields: {
    display: 'flex',
    gap: 2,
    flexDirection: 'row', // Mantieni le date in fila
    marginTop: "20px",
  },
  dateWrapper: {
    width: '300px',
    display: 'flex',
    marginRight: '40px',
    flexDirection: 'column', 
    gap: 8, 
  },
  button: {
    fontSize: '18px',
    fontWeight: 'bold',
    marginTop: '20px',
    marginLeft: 'auto',
    display: 'block',
    width: '120px',
  }
};

export default FormCreaCantiere;
