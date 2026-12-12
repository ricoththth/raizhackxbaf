# stellar/

Contrato Soroban `RecibosEnEspecie`. Diseño en [docs/adr/0002-contrato-soroban.md](../docs/adr/0002-contrato-soroban.md).

> **Borrador.** Compila y pasa sus tests en CI (GitHub Actions, `soroban-sdk` 30). Aún no se ha desplegado en testnet. En Windows local, el control de aplicaciones puede bloquear los build scripts de Cargo; por eso la verificación corre en CI.

## Requisitos

- Rust con el target `wasm32-unknown-unknown`
- [Stellar CLI](https://developers.stellar.org/docs/tools/cli)

## Comandos (testnet)

```powershell
cd stellar
cargo test
stellar contract build
stellar keys generate fundacion --network testnet --fund
stellar contract deploy --wasm target/wasm32-unknown-unknown/release/recibos_en_especie.wasm --source fundacion --network testnet
```

Luego, con el id del contrato devuelto:

```powershell
stellar contract invoke --id <CONTRACT_ID> --source fundacion --network testnet -- inicializar --fundacion fundacion
```

La clave de la fundación nunca se versiona (ver `.gitignore`).
