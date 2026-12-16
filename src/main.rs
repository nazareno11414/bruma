#![windows_subsystem = "windows"]
mod backend;
mod version;
use std::{process::Command, sync::Arc, thread};
use tiny_http::{Header, Response, Server};

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let test = args.iter().any(|arg| arg == "--test" || arg == "--probe");
    let (host, addr) = if test {
        ("localhost:38551", "127.0.0.1:38551")
    } else {
        ("localhost:38549", "127.0.0.1:38549")
    };
    let server = Server::http(addr);
    if !args.iter().any(|a| a == "--test") {
        let mut cmd = Command::new(
            std::env::current_exe()
                .unwrap()
                .with_file_name("Ventana.exe"),
        );
        cmd.args(args);
        if server.is_err() {
            if !test {
                let _ = cmd.arg("--activate").spawn();
            }
            return;
        }
        let Ok(mut win) = cmd.spawn() else { return };
        thread::spawn(move || {
            let _ = win.wait();
            std::process::exit(0)
        });
    }
    let Ok(server) = server else { return };
    if let Ok(v6) = Server::http(if test { "[::1]:38551" } else { "[::1]:38549" }) {
        thread::spawn(move || run(v6, host, 3));
    }
    run(server, host, 4)
}
fn run(server: Server, host: &'static str, threads: usize) {
    let server = Arc::new(server);
    let worker = move || {
        for req in server.incoming_requests() {
            let (mime, body, status) = if !req
                .headers()
                .iter()
                .any(|h| h.field.equiv("Host") && h.value.as_str() == host)
            {
                ("text/plain", String::new(), 403)
            } else {
                match req.url() {
                    "/" => (
                        "text/html",
                        include_str!(concat!(env!("OUT_DIR"), "/app.html")).into(),
                        200,
                    ),
                    "/seed" => ("application/json", include_str!("seed.json").into(), 200),
                    "/version" => ("application/json", version::status(), 200),
                    u if u.starts_with("/feed/") || u.starts_with("/search?q=") => {
                        match backend::request(u) {
                            Some(body) => ("application/json", body, 200),
                            None => ("application/json", "[]".into(), 502),
                        }
                    }
                    _ => ("text/plain", String::new(), 404),
                }
            };
            let _ = req.respond(
                Response::from_string(body)
                    .with_status_code(status)
                    .with_header(
                        Header::from_bytes("Content-Type", format!("{mime}; charset=utf-8"))
                            .unwrap(),
                    ),
            );
        }
    };
    for _ in 1..threads {
        thread::spawn(worker.clone());
    }
    worker()
}
