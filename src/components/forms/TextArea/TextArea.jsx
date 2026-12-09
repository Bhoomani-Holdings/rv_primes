import React from "react";
import './TextArea.css'

function TextArea({label,name,value,error,onChange,autoComplete,}){

  return (
    <div className="textarea-group">
      <label htmlFor={name}>{label}</label>
      <textarea id={name} name={name} value={value} onChange={onChange} autoComplete={autoComplete}/>
      {error && (<span style={{ color: "red" }} className="textarea-error">{error} </span>)}
    </div>
  );
}
export default TextArea;