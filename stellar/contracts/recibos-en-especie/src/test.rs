#![cfg(test)]
use super::*;
use soroban_sdk::{symbol_short, testutils::Address as _, vec, Address, BytesN, Env};

fn h(env: &Env, b: u8) -> BytesN<32> {
    BytesN::from_array(env, &[b; 32])
}

fn setup() -> (Env, Address) {
    let env = Env::default();
    env.mock_all_auths();
    let id = env.register(RecibosEnEspecie, ());
    RecibosEnEspecieClient::new(&env, &id).inicializar(&Address::generate(&env));
    (env, id)
}

#[test]
fn flujo_completo() {
    let (env, id) = setup();
    let c = RecibosEnEspecieClient::new(&env, &id);
    c.registrar_aporte(&h(&env, 1), &vec![&env, 3u32, 20u32]);
    c.mover_a_inventario(&h(&env, 1), &h(&env, 1), &0, &3, &h(&env, 2));
    c.registrar_entrega(&h(&env, 1), &h(&env, 2), &0, &2, &symbol_short!("un_nino"), &1, &h(&env, 3));
    c.registrar_uso_interno(&h(&env, 1), &h(&env, 3), &0, &1, &symbol_short!("alimentar"), &60, &h(&env, 4));
    let a = c.ver_aporte(&h(&env, 1));
    assert_eq!(
        a.items.get(0).unwrap(),
        Item { recibida: 3, en_inventario: 3, entregada: 2, uso_interno: 1 }
    );
    assert_eq!(a.ultimo_hash, h(&env, 4));
}

#[test]
fn no_entrega_mas_de_lo_que_hay_en_inventario() {
    let (env, id) = setup();
    let c = RecibosEnEspecieClient::new(&env, &id);
    c.registrar_aporte(&h(&env, 1), &vec![&env, 5u32]);
    c.mover_a_inventario(&h(&env, 1), &h(&env, 1), &0, &2, &h(&env, 2));
    let r = c.try_registrar_entrega(&h(&env, 1), &h(&env, 2), &0, &3, &symbol_short!("un_nino"), &1, &h(&env, 3));
    assert_eq!(r, Err(Ok(Error::SuperaInventario)));
}

#[test]
fn uso_interno_tambien_respeta_el_inventario() {
    let (env, id) = setup();
    let c = RecibosEnEspecieClient::new(&env, &id);
    c.registrar_aporte(&h(&env, 1), &vec![&env, 5u32]);
    c.mover_a_inventario(&h(&env, 1), &h(&env, 1), &0, &2, &h(&env, 2));
    let r = c.try_registrar_uso_interno(&h(&env, 1), &h(&env, 2), &0, &3, &symbol_short!("alimentar"), &10, &h(&env, 3));
    assert_eq!(r, Err(Ok(Error::SuperaInventario)));
}

#[test]
fn no_pasa_a_inventario_mas_de_lo_recibido() {
    let (env, id) = setup();
    let c = RecibosEnEspecieClient::new(&env, &id);
    c.registrar_aporte(&h(&env, 1), &vec![&env, 2u32]);
    let r = c.try_mover_a_inventario(&h(&env, 1), &h(&env, 1), &0, &3, &h(&env, 2));
    assert_eq!(r, Err(Ok(Error::SuperaRecibido)));
}

#[test]
fn rechaza_hash_previo_incorrecto() {
    let (env, id) = setup();
    let c = RecibosEnEspecieClient::new(&env, &id);
    c.registrar_aporte(&h(&env, 1), &vec![&env, 2u32]);
    let r = c.try_mover_a_inventario(&h(&env, 1), &h(&env, 9), &0, &1, &h(&env, 2));
    assert_eq!(r, Err(Ok(Error::HashPrevioInvalido)));
}

#[test]
fn no_duplica_aportes() {
    let (env, id) = setup();
    let c = RecibosEnEspecieClient::new(&env, &id);
    c.registrar_aporte(&h(&env, 1), &vec![&env, 2u32]);
    let r = c.try_registrar_aporte(&h(&env, 1), &vec![&env, 2u32]);
    assert_eq!(r, Err(Ok(Error::AporteExistente)));
}

#[test]
fn hito_encadena_sin_mover_cantidades() {
    let (env, id) = setup();
    let c = RecibosEnEspecieClient::new(&env, &id);
    c.registrar_aporte(&h(&env, 1), &vec![&env, 2u32]);
    c.registrar_hito(&h(&env, 1), &h(&env, 1), &h(&env, 7));
    let a = c.ver_aporte(&h(&env, 1));
    assert_eq!(a.ultimo_hash, h(&env, 7));
    assert_eq!(a.items.get(0).unwrap().en_inventario, 0);
}
