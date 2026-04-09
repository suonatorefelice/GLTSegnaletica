import React, { useState, useEffect, useRef } from "react";
import {
  Button, IconButton, Dialog, DialogContent,
  Typography, CircularProgress, Alert,
} from "@mui/material";
import AddPhotoAlternateIcon from "@mui/icons-material/AddPhotoAlternate";
import DeleteIcon from "@mui/icons-material/Delete";
import CloseIcon from "@mui/icons-material/Close";
import DownloadIcon from "@mui/icons-material/Download";
import PopupConferma from "./PopupConferma";
import dayjs from "dayjs";

function GalleriaFoto({ interventoId, canDownload = false }) {
  const [foto, setFoto] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [previewId, setPreviewId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const fetchFoto = async () => {
    if (!interventoId) return;
    try {
      const response = await fetch(
        `http://localhost:5001/api/foto/intervento/${interventoId}`
      );
      if (!response.ok) throw new Error("Errore nel recupero delle foto");
      const data = await response.json();
      setFoto(data);
    } catch (err) {
      console.error(err.message);
    }
  };

  useEffect(() => {
    fetchFoto();
  }, [interventoId]);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("foto", file);

    setUploading(true);
    setError(null);
    try {
      const response = await fetch(
        `http://localhost:5001/api/foto/upload/${interventoId}`,
        { method: "POST", body: formData }
      );
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Errore durante il caricamento");
      }
      await fetchFoto();
    } catch (err) {
      console.error(err.message);
      setError(err.message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleConfirmDelete = async () => {
    const fotoId = confirmDeleteId;
    setConfirmDeleteId(null);
    setError(null);
    try {
      const response = await fetch(`http://localhost:5001/api/foto/${fotoId}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Errore durante l'eliminazione");
      await fetchFoto();
      if (previewId === fotoId) setPreviewId(null);
    } catch (err) {
      console.error(err.message);
      setError(err.message);
    }
  };

  const handleDownload = async (fotoId) => {
    try {
      const response = await fetch(`http://localhost:5001/api/foto/${fotoId}/immagine`);
      if (!response.ok) throw new Error("Errore nel download");
      const blob = await response.blob();
      const ext = blob.type.split("/")[1] || "jpg";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `foto_intervento_${interventoId}_${fotoId}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err.message);
      setError("Errore durante il download della foto.");
    }
  };

  if (!interventoId) return null;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <Typography variant="subtitle1" style={styles.title}>
          Foto Intervento
        </Typography>
        <Button
          variant="contained"
          startIcon={uploading ? <CircularProgress size={18} color="inherit" /> : <AddPhotoAlternateIcon />}
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          style={styles.uploadButton}
          size="small"
        >
          {uploading ? "Caricamento..." : "Carica Foto"}
        </Button>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          ref={fileInputRef}
          onChange={handleUpload}
          style={{ display: "none" }}
        />
      </div>

      {error && (
        <Alert severity="error" onClose={() => setError(null)} style={styles.alert}>
          {error}
        </Alert>
      )}

      {foto.length === 0 && (
        <Typography variant="body2" style={styles.emptyText}>
          Nessuna foto caricata per questo intervento.
        </Typography>
      )}

      <div style={styles.grid}>
        {foto.map((f) => (
          <div key={f.ID} style={styles.thumbnailContainer}>
            <img
              src={`http://localhost:5001/api/foto/${f.ID}/immagine`}
              alt={`Foto ${f.ID}`}
              style={styles.thumbnail}
              onClick={() => setPreviewId(f.ID)}
            />
            <IconButton
              size="small"
              onClick={() => setConfirmDeleteId(f.ID)}
              style={styles.deleteButton}
            >
              <DeleteIcon fontSize="small" style={{ color: "white" }} />
            </IconButton>
            <Typography variant="caption" style={styles.caption}>
              {f.data ? dayjs(f.data).format("DD/MM/YYYY") : ""}{" "}
              {f.ora ? f.ora.substring(0, 5) : ""}
            </Typography>
          </div>
        ))}
      </div>

      {/* Conferma eliminazione — usa PopupConferma come il resto dell'app */}
      {confirmDeleteId !== null && (
        <PopupConferma
          testo="Sei sicuro di voler eliminare questa foto?"
          onConfirm={handleConfirmDelete}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}

      {/* Preview foto — un solo Dialog */}
      <Dialog
        open={previewId !== null}
        onClose={() => setPreviewId(null)}
        maxWidth="md"
      >
        <DialogContent style={styles.dialogContent}>
          <IconButton onClick={() => setPreviewId(null)} style={styles.dialogClose}>
            <CloseIcon color="error" />
          </IconButton>
          {previewId && (
            <>
              <img
                src={`http://localhost:5001/api/foto/${previewId}/immagine`}
                alt="Preview"
                style={styles.previewImage}
              />
              {canDownload && (
                <Button
                  variant="contained"
                  startIcon={<DownloadIcon />}
                  onClick={() => handleDownload(previewId)}
                  style={styles.downloadButton}
                >
                  Scarica
                </Button>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

const styles = {
  container: {
    marginTop: "20px",
    paddingTop: "16px",
    borderTop: "1px solid #e0e0e0",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: "12px",
  },
  title: {
    fontWeight: "bold",
    color: "black",
    fontSize: "16px",
  },
  uploadButton: {
    backgroundColor: "#31206e",
    textTransform: "none",
    fontSize: "13px",
  },
  alert: {
    marginBottom: "12px",
  },
  emptyText: {
    color: "#757575",
    fontStyle: "italic",
    marginBottom: "8px",
  },
  grid: {
    display: "flex",
    flexWrap: "wrap",
    gap: "12px",
  },
  thumbnailContainer: {
    position: "relative",
    width: "120px",
    textAlign: "center",
  },
  thumbnail: {
    width: "120px",
    height: "120px",
    objectFit: "cover",
    borderRadius: "6px",
    cursor: "pointer",
    border: "1px solid #e0e0e0",
  },
  deleteButton: {
    position: "absolute",
    top: "2px",
    right: "2px",
    backgroundColor: "rgba(0,0,0,0.5)",
    padding: "2px",
  },
  caption: {
    display: "block",
    color: "#757575",
    marginTop: "4px",
    fontSize: "11px",
  },
  dialogContent: {
    padding: "32px 16px 16px",
    position: "relative",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "16px",
  },
  dialogClose: {
    position: "absolute",
    top: "4px",
    right: "4px",
  },
  previewImage: {
    maxWidth: "100%",
    maxHeight: "70vh",
    borderRadius: "4px",
  },
  downloadButton: {
    backgroundColor: "#31206e",
    textTransform: "none",
  },
};

export default GalleriaFoto;
