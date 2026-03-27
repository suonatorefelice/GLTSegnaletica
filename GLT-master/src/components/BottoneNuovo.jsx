import React from 'react';

function BottoneNuovo({ label, onCreate}) {

  return (
    <>
    <button style={styles.button} onClick={onCreate}>
    {label}
    </button>

    </>
    );
}

/** @type {Record<string, import('react').CSSProperties>} */
const styles = {
    button: {
        marginTop: '30px',  
        backgroundColor: '#31206e',
        color: 'white',
        padding: '15px 30px',
        fontSize: '24px',
        border: 'none',
        borderRadius: '8px',
        cursor: 'pointer',
        display: 'inline-block',
        textAlign: 'center',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
        width: '400px',
        height: '60px',
    },
}  

export default BottoneNuovo;
