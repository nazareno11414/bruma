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
    let out = std::env::var("OUT_DIR").unwrap() + "/icon.o";
    assert!(std::process::Command::new("windres")
        .args(["src/icon.rc", "-O", "coff", "-o", &out])
        .status()
        .unwrap()
        .success());
    println!("cargo:rustc-link-arg={}", out);
}
