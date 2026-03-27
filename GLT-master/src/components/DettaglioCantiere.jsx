import React, { useState, useEffect } from "react";
import ClearIcon from "@mui/icons-material/Clear";
import { Modal, Box, IconButton, TextField, Button, Typography, List, ListItem, ListItemText } from "@mui/material";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers";
import 'dayjs/locale/en-gb';
import dayjs from "dayjs";

function DettaglioCantiere({ open, onClose, cantiereId, nomeCantiere, cliente, luogo, dataInizio, dataFine, onModifica }) {
  const [formData, setFormData] = useState({
    nomeCantiere: nomeCantiere || "",
    cliente: cliente || "",
    luogo: luogo || "",
    dataInizio: dataInizio ? dayjs(dataInizio, 'YYYY-MM-DD') : null, 
    dataFine: dataFine ? dayjs(dataFine, 'YYYY-MM-DD') : null,       
  });

  const [interventi, setInterventi] = useState([]);
  const [loadingInterventi, setLoadingInterventi] = useState(false);
  const [errorInterventi, setErrorInterventi] = useState(null);

  // Sincronizza formData con le props
  useEffect(() => {
    setFormData({
      nomeCantiere: nomeCantiere || "",
      cliente: cliente || "",
      luogo: luogo || "",
      dataInizio: dataInizio ? dayjs(dataInizio, 'YYYY-MM-DD') : null,
      dataFine: dataFine ? dayjs(dataFine, 'YYYY-MM-DD') : null,
    });
  }, [nomeCantiere, cliente, luogo, dataInizio, dataFine]);

  useEffect(() => {
    if (open && cantiereId) {
      fetchInterventi();
    }
  }, [open, cantiereId]);

  const fetchInterventi = async () => {
    setLoadingInterventi(true);
    setErrorInterventi(null);
    try {
      const response = await fetch(`http://localhost:5001/api/interventi/${cantiereId}/interventi`);
      if (!response.ok) throw new Error("Errore durante il recupero degli interventi");
      const data = await response.json();
      setInterventi(data);
    } catch (error) {
      console.error(error.message);
      setErrorInterventi(error.message);
    } finally {
      setLoadingInterventi(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prevState) => ({ ...prevState, [name]: value }));
  };

  const handleDateChange = (name, value) => {
    setFormData((prevState) => ({ ...prevState, [name]: value }));
  };

  const handleSave = () => {
    const updatedCantiere = {
      ID: cantiereId,
      ...formData,
      dataInizio: formData.dataInizio ? formData.dataInizio.format('YYYY-MM-DD') : null,
      dataFine: formData.dataFine ? formData.dataFine.format('YYYY-MM-DD') : null,
    };
    onModifica(updatedCantiere);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose}>
      <Box sx={styles.modal}>
        <div style={styles.header}>
          <h1 style={styles.title}>
            Dettaglio Cantiere: <span style={styles.nomeCantiere}></span>
          </h1>
          
          <TextField
              size="small"
              name="nomeCantiere"
              value={formData.nomeCantiere}
              onChange={handleChange}
              variant="standard"
              fullWidth
              InputProps={{
                style: {
                  fontSize: "22px",
                  fontWeight: "bold",
                },
              }}
              style={styles.textField3}/>
       
          <IconButton
            aria-label="close"
            size="large"
            onClick={onClose}
            style={styles.clearIcon}
          >
            <ClearIcon fontSize="inherit" />
          </IconButton>
        </div>
        <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en-gb">
          <div style={styles.content}>
            <div style={styles.row}>
              <div style={styles.column}>
                <Typography variant="subtitle1" style={styles.label}>
                  Cliente
                </Typography>
                <TextField
                  size="small"
                  name="cliente"
                  value={formData.cliente}
                  onChange={handleChange}
                  variant="outlined"
                  fullWidth
                  style={styles.textField}
                />
              </div>
              <div style={styles.column}>
                <Typography variant="subtitle1" style={styles.label}>
                  Luogo
                </Typography>
                <TextField
                  size="small"
                  name="luogo"
                  value={formData.luogo}
                  onChange={handleChange}
                  variant="outlined"
                  fullWidth
                  style={styles.textField2}
                />
              </div>
            </div>
            {/* Sezione Date */}
            <div style={styles.row}>
              <div style={styles.columnDate}>
                <Typography variant="subtitle1" style={styles.label}>
                  Data Inizio Cantiere
                </Typography>
                <DatePicker
                  inputFormat="DD-MM-YYYY"
                  value={formData.dataInizio}
                  onChange={(newValue) => handleDateChange("dataInizio", newValue)}
                  renderInput={(params) => <TextField {...params} fullWidth size="small" />}
                />
              </div>
            </div>
            <div style={styles.row}>
              <div style={styles.columnDate}>
                <Typography variant="subtitle1" style={styles.label}>
                  Data Prevista Fine Cantiere
                </Typography>
                <DatePicker
                  inputFormat="DD-MM-YYYY"
                  value={formData.dataFine}
                  onChange={(newValue) => handleDateChange("dataFine", newValue)}
                  renderInput={(params) => <TextField {...params} fullWidth size="small" />}
                />
              </div>
              {/* Sezione Interventi */}
              <div style={styles.columnInterventi}>
                <Typography variant="subtitle1" style={styles.label}>
                  Interventi
                </Typography>
                {loadingInterventi && <Typography>Caricamento interventi...</Typography>}
                {errorInterventi && <Typography color="error">{errorInterventi}</Typography>}
                {!loadingInterventi && !errorInterventi && interventi.length === 0 && (
                  <Typography>Nessun intervento associato.</Typography>
                )}
                {!loadingInterventi && !errorInterventi && interventi.length > 0 && (
                  <div style={styles.interventiListContainer}>
                    <List>
                      {interventi.map((intervento) => (
                        <ListItem key={intervento.ID} divider>
                          <ListItemText
                            secondary={intervento.descrizione}
                          />
                        </ListItem>
                      ))}
                    </List>
                  </div>
                )}
              </div>
            </div>
          </div>
        </LocalizationProvider>
        <Button
          variant="contained"
          onClick={handleSave}
          style={{ ...styles.modificaButton, textTransform: 'none' }}
        >
          Modifica
        </Button>
      </Box>
    </Modal>
  );
}

/** @type {Record<string, import('react').CSSProperties>} */
const styles = {
  modal: {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    width: "800px",
    bgcolor: "background.paper",
    borderRadius: "8px",
    boxShadow: "0px 2px 10px rgba(0, 0, 0, 0.1)",
    padding: "20px",
    maxWidth: "95vw",
    outline: "none",
    maxHeight: "90vh", // Limita l'altezza massima del modal
    overflowY: "auto",  // Abilita lo scroll verticale per l'intero modal se necessario
  },
  header: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
  },
  title: {
    fontSize: "30px",
    fontWeight: "bold",
    color: "#000",
    marginTop: "5px",
  },
  nomeCantiere: {
    fontStyle: "italic",
  },
  clearIcon: {
    position: "absolute", // Posiziona la "X" in alto a destra
    top: "10px",
    right: "10px",
    color: "red",
    fontSize: "40px",
    outline: "none",
  },
  content: {
    marginTop: "20px",
  },
  row: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: "16px",
  },
  columnDate: {
    flex: 1,
    marginBottom: "16px",
  },
  columnInterventi: {
    flex: 1,
  },
  interventiListContainer: {
    maxHeight: '200px', // Imposta l'altezza massima per la lista degli interventi
    overflowY: 'auto',   // Abilita lo scroll verticale solo per la lista
    paddingRight: '10px', // Aggiungi padding per evitare che il contenuto tocchi lo scroll bar
    border: '1px solid #ddd', // aggiunge un bordo per separare visivamente
    borderRadius: '4px',      // arrotonda gli angoli del bordo
    backgroundColor: '#f9f9f9',
  },
  column: {
    flex: 1,
    marginRight: "8px",
  },
  textField: {
    marginBottom: "16px",
    width: "100%",
  },
  textField2: {
    marginBottom: "16px",
  },
  textField3: {
    flex: 1,
    fontStyle: "italic",
  },
  modificaButton: {
    backgroundColor: "#31206e",
    color: "white",
    fontWeight: "bold",
    padding: "10px 20px",
    borderRadius: "8px",
    fontSize: "20px",
    cursor: "pointer",
    display: "block",
    marginTop: "20px",
    marginLeft: "auto",
  },
  label: {
    color: "black",
    marginBottom: "8px",
  },
};

export default DettaglioCantiere;
