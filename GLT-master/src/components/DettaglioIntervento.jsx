import React, { useState, useEffect } from "react";
import ClearIcon from "@mui/icons-material/Clear";
import {
  Modal, Box, IconButton, TextField, Button, Typography,
  Select, MenuItem, FormControl, InputLabel,
} from "@mui/material";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers";
import "dayjs/locale/en-gb";
import dayjs from "dayjs";
import GalleriaFoto from "./GalleriaFoto";

function DettaglioIntervento({ open, onClose, intervento, onModifica, cantieri, operai, readOnlyAssignment = false, canDownload = false }) {
  const [formData, setFormData] = useState({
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
  });

  useEffect(() => {
    if (intervento) {
      setFormData({
        descrizione: intervento.descrizione || "",
        carburante: intervento.carburante ?? "",
        data: intervento.data ? dayjs(intervento.data, "YYYY-MM-DD") : null,
        tipo_lavorazione: intervento.tipo_lavorazione || "orizzontale",
        inizio_lavoro: intervento.inizio_lavoro ? intervento.inizio_lavoro.substring(0, 5) : "",
        fine_lavoro: intervento.fine_lavoro ? intervento.fine_lavoro.substring(0, 5) : "",
        automezzo: intervento.automezzo || "",
        Cantiere: intervento.Cantiere || "",
        Caposquadra: intervento.Caposquadra || "",
        stato: intervento.stato || "aperto",
        disco_60: intervento.disco_60 ?? "",
        disco_90: intervento.disco_90 ?? "",
        triangolo_60: intervento.triangolo_60 ?? "",
        triangolo_90: intervento.triangolo_90 ?? "",
        triangolo_120: intervento.triangolo_120 ?? "",
        pannello: intervento.pannello ?? "",
        barriera: intervento.barriera ?? "",
        sostegno: intervento.sostegno ?? "",
        bidone: intervento.bidone ?? "",
        sacco_perline: intervento.sacco_perline ?? "",
        diluente: intervento.diluente ?? "",
        traccialinea: intervento.traccialinea ?? "",
      });
    }
  }, [intervento]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = () => {
    const updated = {
      ...formData,
      ID: intervento.ID,
      data: formData.data ? formData.data.format("YYYY-MM-DD") : null,
    };
    onModifica(updated);
    onClose();
  };

  const isVerticale = formData.tipo_lavorazione === "verticale";
  const isOrizzontale = formData.tipo_lavorazione === "orizzontale";

  return (
    <Modal open={open} onClose={onClose}>
      <Box sx={styles.modal}>
        <div style={styles.header}>
          <Typography variant="h5" style={styles.title}>
            Dettaglio Intervento
          </Typography>
          <IconButton aria-label="close" size="large" onClick={onClose} style={styles.clearIcon}>
            <ClearIcon fontSize="inherit" />
          </IconButton>
        </div>

        <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en-gb">
          <div style={styles.content}>
            {/* Descrizione */}
            <Typography variant="subtitle1" style={styles.label}>Descrizione</Typography>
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
                <Typography variant="subtitle1" style={styles.label}>Data</Typography>
                <DatePicker
                  inputFormat="DD-MM-YYYY"
                  value={formData.data}
                  onChange={(val) => setFormData((prev) => ({ ...prev, data: val }))}
                  renderInput={(params) => <TextField {...params} size="small" fullWidth />}
                />
              </div>
              <div style={styles.column}>
                <Typography variant="subtitle1" style={styles.label}>Tipo Lavorazione</Typography>
                <FormControl fullWidth size="small">
                  <Select name="tipo_lavorazione" value={formData.tipo_lavorazione} onChange={handleChange} disabled={readOnlyAssignment}>
                    <MenuItem value="orizzontale">Orizzontale</MenuItem>
                    <MenuItem value="verticale">Verticale</MenuItem>
                  </Select>
                </FormControl>
              </div>
              <div style={styles.column}>
                <Typography variant="subtitle1" style={styles.label}>Stato</Typography>
                <FormControl fullWidth size="small">
                  <Select name="stato" value={formData.stato} onChange={handleChange} disabled={readOnlyAssignment}>
                    <MenuItem value="aperto">Aperto</MenuItem>
                    <MenuItem value="chiuso">Chiuso</MenuItem>
                  </Select>
                </FormControl>
              </div>
            </div>

            {/* Riga 2: Orari, Automezzo, Carburante */}
            <div style={styles.row}>
              <div style={styles.column}>
                <Typography variant="subtitle1" style={styles.label}>Inizio Lavoro</Typography>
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
                <Typography variant="subtitle1" style={styles.label}>Fine Lavoro</Typography>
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
                <Typography variant="subtitle1" style={styles.label}>Automezzo</Typography>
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
                <Typography variant="subtitle1" style={styles.label}>Carburante (€)</Typography>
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
                <Typography variant="subtitle1" style={styles.label}>Cantiere</Typography>
                <FormControl fullWidth size="small">
                  <Select name="Cantiere" value={formData.Cantiere} onChange={handleChange} disabled={readOnlyAssignment}>
                    {cantieri.map((c) => (
                      <MenuItem key={c.ID} value={c.ID}>{c.nome}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </div>
              <div style={styles.column}>
                <Typography variant="subtitle1" style={styles.label}>Caposquadra</Typography>
                <FormControl fullWidth size="small">
                  <Select name="Caposquadra" value={formData.Caposquadra} onChange={handleChange} disabled={readOnlyAssignment}>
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
                <Typography variant="subtitle1" style={{ ...styles.label, marginTop: "16px", fontWeight: "bold" }}>
                  Materiali Segnaletica Verticale
                </Typography>
                <div style={styles.row}>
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
                      <Typography variant="caption" style={styles.label}>{field.label}</Typography>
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
                <Typography variant="subtitle1" style={{ ...styles.label, marginTop: "16px", fontWeight: "bold" }}>
                  Materiali Segnaletica Orizzontale
                </Typography>
                <div style={styles.row}>
                  {[
                    { name: "bidone", label: "Bidone" },
                    { name: "sacco_perline", label: "Sacco Perline" },
                    { name: "diluente", label: "Diluente" },
                    { name: "traccialinea", label: "Traccialinea" },
                  ].map((field) => (
                    <div key={field.name} style={styles.materialColumn}>
                      <Typography variant="caption" style={styles.label}>{field.label}</Typography>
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

            {/* Sezione Foto */}
            <GalleriaFoto interventoId={intervento?.ID} canDownload={canDownload} />
          </div>
        </LocalizationProvider>

        <Button
          variant="contained"
          onClick={handleSave}
          style={{ ...styles.saveButton, textTransform: "none" }}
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
    width: "900px",
    bgcolor: "background.paper",
    borderRadius: "8px",
    boxShadow: "0px 2px 10px rgba(0, 0, 0, 0.1)",
    padding: "24px",
    maxWidth: "95vw",
    outline: "none",
    maxHeight: "90vh",
    overflowY: "auto",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "16px",
  },
  title: {
    fontSize: "26px",
    fontWeight: "bold",
    color: "#000",
  },
  clearIcon: {
    position: "absolute",
    top: "10px",
    right: "10px",
    color: "red",
    fontSize: "40px",
    outline: "none",
  },
  content: {
    marginTop: "8px",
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
  materialColumn: {
    flex: 1,
    minWidth: "100px",
  },
  fieldFull: {
    marginBottom: "16px",
    width: "100%",
  },
  label: {
    color: "black",
    marginBottom: "6px",
    display: "block",
  },
  saveButton: {
    backgroundColor: "#31206e",
    color: "white",
    fontWeight: "bold",
    padding: "10px 20px",
    borderRadius: "8px",
    fontSize: "18px",
    cursor: "pointer",
    display: "block",
    marginTop: "20px",
    marginLeft: "auto",
  },
};

export default DettaglioIntervento;
