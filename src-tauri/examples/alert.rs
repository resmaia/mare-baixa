#[path = "../src/alerts.rs"]
mod alerts;
fn main() {
    println!(
        "{:?}",
        alerts::show(
            "Maré Baixa - Sunset Edition · Teste de notificação",
            "Avisos de downloads e gravações ativados."
        )
    );
}

