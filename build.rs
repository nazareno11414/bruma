fn main() {
    let html = std::fs::read_to_string("src/index.html")
        .unwrap()
        .replace(
            "/*DISCOVERY_STYLE*/",
            &std::fs::read_to_string("src/discovery.css").unwrap(),
        )
        .replace(
            "/*DISCOVERY*/",
            &std::fs::read_to_string("src/discovery.js").unwrap(),
        )
        .replace(
            "/*SEED*/",
            &std::fs::read_to_string("src/seed.json")
                .unwrap()
                .replace('<', "\\u003c"),
        );
    std::fs::write(std::env::var("OUT_DIR").unwrap() + "/app.html", html).unwrap();
    println!("cargo:rerun-if-changed=src");
    // Ícono y datos de versión del ejecutable (nombre y versión del producto en Propiedades de Windows).
    let version = std::env::var("CARGO_PKG_VERSION").unwrap();
    let rc = std::env::var("OUT_DIR").unwrap() + "/bruma.rc";
    std::fs::write(
        &rc,
        format!(
            r#"1 ICON "src/bruma.ico"
1 VERSIONINFO
FILEVERSION {commas},0
PRODUCTVERSION {commas},0
BEGIN
 BLOCK "StringFileInfo"
 BEGIN
  BLOCK "040904B0"
  BEGIN
   VALUE "CompanyName", "nazareno11414\0"
   VALUE "FileDescription", "Bruma\0"
   VALUE "FileVersion", "{version}\0"
   VALUE "LegalCopyright", "MIT License\0"
   VALUE "OriginalFilename", "Bruma.exe\0"
   VALUE "ProductName", "Bruma\0"
   VALUE "ProductVersion", "{version}\0"
  END
 END
 BLOCK "VarFileInfo"
 BEGIN
  VALUE "Translation", 0x0409, 1200
 END
END
"#,
            commas = version.replace('.', ","),
            version = version
        ),
    )
    .unwrap();
    let out = std::env::var("OUT_DIR").unwrap() + "/icon.o";
    assert!(std::process::Command::new("windres")
        .args([rc.as_str(), "-O", "coff", "-o", &out])
        .status()
        .unwrap()
        .success());
    println!("cargo:rustc-link-arg={}", out);
}
