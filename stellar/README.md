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

## Despliegue actual en testnet

| | |
|---|---|
| Red | Testnet (`Test SDF Network ; September 2015`) |
| Contrato | `CDMDWW27NV5KBLV36NMJKIV4PBNNB7WNVTPEUJIWG7UXO43ZMBOPGKUY` ([ver en Stellar Lab](https://lab.stellar.org/r/testnet/contract/CDMDWW27NV5KBLV36NMJKIV4PBNNB7WNVTPEUJIWG7UXO43ZMBOPGKUY)) |
| Cuenta de la fundación | `GDO6G5A46HW4HL4KJ3TJSI2XO2XJ3HEPRVJYF2XJUZDECZYGWZSSGSTP` (alias local `fundacion`) |
| Hash del wasm | `1aba4239f5868b843d6ad4287bc8c335ba2a59d3616475db4839da801f05a506` |

Es un despliegue de prueba: la clave de la cuenta vive solo en la máquina de quien desplegó (`~/.config/stellar/identity/`) y no está en el repo. El aporte con hash `0101…01` que hay en el contrato es de pruebas.

Ejemplo de consulta:

```powershell
stellar contract invoke --id CDMDWW27NV5KBLV36NMJKIV4PBNNB7WNVTPEUJIWG7UXO43ZMBOPGKUY --source fundacion --network testnet -- ver_aporte --recibo_hash 0101010101010101010101010101010101010101010101010101010101010101
```
