import React, { useState } from "react";
import {
  Modal, Box, Typography, TextField, Button, IconButton,
  Select, MenuItem, FormControl,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import "dayjs/locale/en-gb";

function FormCreaIntervento({ open, onClose, onSubmit, cantieri, operai }) {
  const emptyForm = {
    descrizione: "",
    carburante: "",
    data: null,
    tipo_lavorazione: "orizzontale",
    inizio_lavoro: "",
    fine_lavoro: "",
    automezzo: "",
    Cantiere: "",
    Caposquadra: "",
    stato: "aperto",
    disco_60: "", disco_90: "", triangolo_60: "", triangolo_90: "", triangolo_120: "",
    pannello: "", barriera: "", sostegno: "",
    bidone: "", sacco_perline: "", diluente: "", traccialinea: "",
  };

  const [formData, setFormData] = useState(emptyForm);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = () => {
    const dataToSubmit = {
      ...formData,
      data: formData.data ? formData.data.format("YYYY-MM-DD") : null,
    };
    onSubmit(dataToSubmit);
    setFormData(emptyForm);
    onClose();
  };

  const isVerticale = formData.tipo_lavorazione === "verticale";
  const isOrizzontale = formData.tipo_lavorazione === "orizzontale";

  return (
    <Modal open={open} onClose={onClose}>
      <Box sx={styles.modal}>
        <Box sx={styles.header}>
          <Typography variant="h5" style={styles.title}>
            Nuovo Intervento
          </Typography>
          <IconButton onClick={onClose} style={styles.closeButton}>
            <CloseIcon color="error" fontSize="inherit" />
          </IconButton>
        </Box>

        <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en-gb">
          {/* Descrizione */}
          <Typography variant="subtitle1" style={styles.subtitle}>Descrizione</Typography>
          <TextField
            name="descrizione"
            value={formData.descrizione}
            onChange={handleChange}
            multiline
            rows={2}
            variant="outlined"
            fullWidth
            style={styles.fieldFull}
          />

          {/* Riga 1: Data, Tipo, Stato */}
          <div style={styles.row}>
            <div style={styles.column}>
              <Typography variant="subtitle1" style={styles.subtitle}>Data</Typography>
              <DatePicker
                inputFormat="DD-MM-YYYY"
                label="Data"
                value={formData.data}
                onChange={(val) => setFormData((prev) => ({ ...prev, data: val }))}
                renderInput={(params) => <TextField {...params} size="small" fullWidth />}
              />
            </div>
            <div style={styles.column}>
              <Typography variant="subtitle1" style={styles.subtitle}>Tipo Lavorazione</Typography>
              <FormControl fullWidth size="small">
                <Select name="tipo_lavorazione" value={formData.tipo_lavorazione} onChange={handleChange}>
                  <MenuItem value="orizzontale">Orizzontale</MenuItem>
                  <MenuItem value="verticale">Verticale</MenuItem>
                </Select>
              </FormControl>
            </div>
            <div style={styles.column}>
              <Typography variant="subtitle1" style={styles.subtitle}>Stato</Typography>
              <FormControl fullWidth size="small">
                <Select name="stato" value={formData.stato} onChange={handleChange}>
                  <MenuItem value="aperto">Aperto</MenuItem>
                  <MenuItem value="chiuso">Chiuso</MenuItem>
                </Select>
              </FormControl>
            </div>
          </div>

          {/* Riga 2: Orari, Automezzo, Carburante */}
          <div style={styles.row}>
            <div style={styles.column}>
              <Typography variant="subtitle1" style={styles.subtitle}>Inizio Lavoro</Typography>
              <TextField
                name="inizio_lavoro"
                type="time"
                value={formData.inizio_lavoro}
                onChange={handleChange}
                size="small"
                fullWidth
                InputLabelProps={{ shrink: true }}
              />
            </div>
            <div style={styles.column}>
              <Typography variant="subtitle1" style={styles.subtitle}>Fine Lavoro</Typography>
              <TextField
                name="fine_lavoro"
                type="time"
                value={formData.fine_lavoro}
                onChange={handleChange}
                size="small"
                fullWidth
                InputLabelProps={{ shrink: true }}
              />
            </div>
            <div style={styles.column}>
              <Typography variant="subtitle1" style={styles.subtitle}>Automezzo</Typography>
              <TextField
                name="automezzo"
                value={formData.automezzo}
                onChange={handleChange}
                size="small"
                fullWidth
                inputProps={{ maxLength: 7 }}
              />
            </div>
            <div style={styles.column}>
              <Typography variant="subtitle1" style={styles.subtitle}>Carburante (€)</Typography>
              <TextField
                name="carburante"
                type="number"
                value={formData.carburante}
                onChange={handleChange}
                size="small"
                fullWidth
              />
            </div>
          </div>

          {/* Riga 3: Cantiere, Caposquadra */}
          <div style={styles.row}>
            <div style={styles.column}>
              <Typography variant="subtitle1" style={styles.subtitle}>Cantiere</Typography>
              <FormControl fullWidth size="small">
                <Select name="Cantiere" value={formData.Cantiere} onChange={handleChange} displayEmpty>
                  <MenuItem value="" disabled>Seleziona cantiere</MenuItem>
                  {cantieri.map((c) => (
                    <MenuItem key={c.ID} value={c.ID}>{c.nome}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </div>
            <div style={styles.column}>
              <Typography variant="subtitle1" style={styles.subtitle}>Caposquadra</Typography>
              <FormControl fullWidth size="small">
                <Select name="Caposquadra" value={formData.Caposquadra} onChange={handleChange} displayEmpty>
                  <MenuItem value="" disabled>Seleziona caposquadra</MenuItem>
                  {operai.map((o) => (
                    <MenuItem key={o.ID} value={o.ID}>{o.Nome} {o.Cognome}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </div>
          </div>

          {/* Materiali Verticale */}
          {isVerticale && (
            <>
              <Typography variant="subtitle1" style={{ ...styles.subtitle, fontWeight: "bold", marginTop: "8px" }}>
                Materiali Segnaletica Verticale
              </Typography>
              <div style={styles.materialsRow}>
                {[
                  { name: "disco_60", label: "Disco 60" },
                  { name: "disco_90", label: "Disco 90" },
                  { name: "triangolo_60", label: "Triangolo 60" },
                  { name: "triangolo_90", label: "Triangolo 90" },
                  { name: "triangolo_120", label: "Triangolo 120" },
                  { name: "pannello", label: "Pannello" },
                  { name: "barriera", label: "Barriera" },
                  { name: "sostegno", label: "Sostegno" },
                ].map((field) => (
                  <div key={field.name} style={styles.materialColumn}>
                    <Typography variant="caption" style={styles.subtitle}>{field.label}</Typography>
                    <TextField
                      name={field.name}
                      type="number"
                      value={formData[field.name]}
                      onChange={handleChange}
                      size="small"
                      fullWidth
                      inputProps={{ min: 0 }}
                    />
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Materiali Orizzontale */}
          {isOrizzontale && (
            <>
              <Typography variant="subtitle1" style={{ ...styles.subtitle, fontWeight: "bold", marginTop: "8px" }}>
                Materiali Segnaletica Orizzontale
              </Typography>
              <div style={styles.materialsRow}>
                {[
                  { name: "bidone", label: "Bidone" },
                  { name: "sacco_perline", label: "Sacco Perline" },
                  { name: "diluente", label: "Diluente" },
                  { name: "traccialinea", label: "Traccialinea" },
                ].map((field) => (
                  <div key={field.name} style={styles.materialColumn}>
                    <Typography variant="caption" style={styles.subtitle}>{field.label}</Typography>
                    <TextField
                      name={field.name}
                      type="number"
                      value={formData[field.name]}
                      onChange={handleChange}
                      size="small"
                      fullWidth
                      inputProps={{ min: 0 }}
                    />
                  </div>
                ))}
              </div>
            </>
          )}
        </LocalizationProvider>

        <Button
          variant="contained"
          color="success"
          onClick={handleSubmit}
          style={{ ...styles.button, textTransform: "none" }}
        >
          CREA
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
    width: "900px",
    bgcolor: "background.paper",
    borderRadius: "8px",
    boxShadow: 24,
    p: 3,
    maxWidth: "95vw",
    maxHeight: "90vh",
    overflowY: "auto",
    outline: "none",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    mb: 2,
  },
  title: {
    fontSize: "26px",
    fontWeight: "bold",
    color: "black",
  },
  closeButton: {
    position: "absolute",
    top: "10px",
    right: "10px",
    color: "red",
    fontSize: "40px",
    outline: "none",
  },
  subtitle: {
    fontSize: "14px",
    color: "black",
    marginBottom: "6px",
    display: "block",
  },
  fieldFull: {
    marginBottom: "16px",
    width: "100%",
  },
  row: {
    display: "flex",
    gap: "16px",
    marginBottom: "16px",
    flexWrap: "wrap",
  },
  column: {
    flex: 1,
    minWidth: "150px",
  },
  materialsRow: {
    display: "flex",
    gap: "12px",
    marginBottom: "16px",
    flexWrap: "wrap",
  },
  materialColumn: {
    flex: 1,
    minWidth: "90px",
  },
  button: {
    fontSize: "18px",
    fontWeight: "bold",
    marginTop: "16px",
    marginLeft: "auto",
    display: "block",
    width: "120px",
  },
};

export default FormCreaIntervento;
