#![no_std]
//! Contrato único para todos los aportes en especie. Ver docs/adr/0002-contrato-soroban.md.
//!
//! ESTADO: borrador. Compila y pasa los tests en CI; solo en testnet.

use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, symbol_short, Address, BytesN, Env,
    Symbol, Vec,
};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    YaInicializado = 1,
    NoInicializado = 2,
    AporteExistente = 3,
    AporteNoExiste = 4,
    ItemInvalido = 5,
    CantidadInvalida = 6,
    SuperaRecibido = 7,
    SuperaInventario = 8,
    HashPrevioInvalido = 9,
}

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Fundacion,
    Aporte(BytesN<32>),
}

/// Contabilidad de un ítem. Invariante: entregada + uso_interno <= en_inventario <= recibida.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Item {
    pub recibida: u32,
    pub en_inventario: u32,
    pub entregada: u32,
    pub uso_interno: u32,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Aporte {
    pub items: Vec<Item>,
    /// Hash del último evento. Al registrar el aporte es el hash del recibo.
    pub ultimo_hash: BytesN<32>,
}

const TTL_MIN: u32 = 100_000;
const TTL_MAX: u32 = 500_000;

fn exigir_fundacion(env: &Env) -> Result<(), Error> {
    let f: Address = env
        .storage()
        .instance()
        .get(&DataKey::Fundacion)
        .ok_or(Error::NoInicializado)?;
    f.require_auth();
    Ok(())
}

fn cargar(env: &Env, h: &BytesN<32>) -> Result<Aporte, Error> {
    env.storage()
        .persistent()
        .get(&DataKey::Aporte(h.clone()))
        .ok_or(Error::AporteNoExiste)
}

fn guardar(env: &Env, h: &BytesN<32>, a: &Aporte) {
    let k = DataKey::Aporte(h.clone());
    env.storage().persistent().set(&k, a);
    env.storage().persistent().extend_ttl(&k, TTL_MIN, TTL_MAX);
}

/// Aplica un cambio de cantidad a un ítem, valida la cadena de hashes y emite el evento.
/// `destino` es una categoría genérica y `beneficiarios` solo un número: nunca nombres.
fn transicion(
    env: &Env,
    recibo_hash: BytesN<32>,
    hash_previo: BytesN<32>,
    evento_hash: BytesN<32>,
    item: u32,
    cantidad: u32,
    tipo: Symbol,
    destino: Symbol,
    beneficiarios: u32,
    aplicar: fn(&mut Item, u32) -> Result<(), Error>,
) -> Result<(), Error> {
    exigir_fundacion(env)?;
    if cantidad == 0 {
        return Err(Error::CantidadInvalida);
    }
    let mut aporte = cargar(env, &recibo_hash)?;
    if aporte.ultimo_hash != hash_previo {
        return Err(Error::HashPrevioInvalido);
    }
    let mut it = aporte.items.get(item).ok_or(Error::ItemInvalido)?;
    aplicar(&mut it, cantidad)?;
    aporte.items.set(item, it);
    aporte.ultimo_hash = evento_hash.clone();
    guardar(env, &recibo_hash, &aporte);
    env.events().publish(
        (tipo, recibo_hash),
        (item, cantidad, destino, beneficiarios, hash_previo, evento_hash),
    );
    Ok(())
}

fn a_inventario(it: &mut Item, c: u32) -> Result<(), Error> {
    if c > it.recibida - it.en_inventario {
        return Err(Error::SuperaRecibido);
    }
    it.en_inventario += c;
    Ok(())
}

fn a_entrega(it: &mut Item, c: u32) -> Result<(), Error> {
    if c > it.en_inventario - it.entregada - it.uso_interno {
        return Err(Error::SuperaInventario);
    }
    it.entregada += c;
    Ok(())
}

fn a_uso_interno(it: &mut Item, c: u32) -> Result<(), Error> {
    if c > it.en_inventario - it.entregada - it.uso_interno {
        return Err(Error::SuperaInventario);
    }
    it.uso_interno += c;
    Ok(())
}

#[contract]
pub struct RecibosEnEspecie;

#[contractimpl]
impl RecibosEnEspecie {
    /// Define la cuenta de la fundación, que es la única que puede registrar cambios.
    pub fn inicializar(env: Env, fundacion: Address) -> Result<(), Error> {
        if env.storage().instance().has(&DataKey::Fundacion) {
            return Err(Error::YaInicializado);
        }
        env.storage().instance().set(&DataKey::Fundacion, &fundacion);
        Ok(())
    }

    /// Crea el aporte. La clave es el hash canónico del recibo (incluye salt, así que es único).
    /// `cantidades` es la cantidad recibida de cada ítem, en el mismo orden del recibo.
    pub fn registrar_aporte(
        env: Env,
        recibo_hash: BytesN<32>,
        cantidades: Vec<u32>,
    ) -> Result<(), Error> {
        exigir_fundacion(&env)?;
        if env.storage().persistent().has(&DataKey::Aporte(recibo_hash.clone())) {
            return Err(Error::AporteExistente);
        }
        if cantidades.is_empty() {
            return Err(Error::ItemInvalido);
        }
        let mut items = Vec::new(&env);
        for c in cantidades.iter() {
            if c == 0 {
                return Err(Error::CantidadInvalida);
            }
            items.push_back(Item { recibida: c, en_inventario: 0, entregada: 0, uso_interno: 0 });
        }
        let aporte = Aporte { items, ultimo_hash: recibo_hash.clone() };
        guardar(&env, &recibo_hash, &aporte);
        env.events().publish((symbol_short!("aporte"), recibo_hash), cantidades);
        Ok(())
    }

    pub fn mover_a_inventario(
        env: Env,
        recibo_hash: BytesN<32>,
        hash_previo: BytesN<32>,
        item: u32,
        cantidad: u32,
        evento_hash: BytesN<32>,
    ) -> Result<(), Error> {
        transicion(
            &env, recibo_hash, hash_previo, evento_hash, item, cantidad,
            symbol_short!("inventar"), symbol_short!("ninguno"), 0, a_inventario,
        )
    }

    /// Entrega directa a un niño, varios niños o una familia.
    /// `destino` es una categoría genérica (p. ej. `un_nino`, `los_ninos`, `una_familia`) y
    /// `beneficiarios` cuántas personas se benefician. Nunca nombres.
    pub fn registrar_entrega(
        env: Env,
        recibo_hash: BytesN<32>,
        hash_previo: BytesN<32>,
        item: u32,
        cantidad: u32,
        destino: Symbol,
        beneficiarios: u32,
        evento_hash: BytesN<32>,
    ) -> Result<(), Error> {
        transicion(
            &env, recibo_hash, hash_previo, evento_hash, item, cantidad,
            symbol_short!("entrega"), destino, beneficiarios, a_entrega,
        )
    }

    /// Lo que se queda para el funcionamiento de la fundación.
    /// `destino` es la categoría (p. ej. `alimentacion`, `psicomotriz`, `autocuidado`) y
    /// `beneficiarios` cuántos niños se benefician (0 si no aplica).
    pub fn registrar_uso_interno(
        env: Env,
        recibo_hash: BytesN<32>,
        hash_previo: BytesN<32>,
        item: u32,
        cantidad: u32,
        destino: Symbol,
        beneficiarios: u32,
        evento_hash: BytesN<32>,
    ) -> Result<(), Error> {
        transicion(
            &env, recibo_hash, hash_previo, evento_hash, item, cantidad,
            symbol_short!("interno"), destino, beneficiarios, a_uso_interno,
        )
    }

    /// No mueve cantidades: deja en la red el hash de una foto o documento de un avance.
    pub fn registrar_hito(
        env: Env,
        recibo_hash: BytesN<32>,
        hash_previo: BytesN<32>,
        evidencia_hash: BytesN<32>,
    ) -> Result<(), Error> {
        exigir_fundacion(&env)?;
        let mut aporte = cargar(&env, &recibo_hash)?;
        if aporte.ultimo_hash != hash_previo {
            return Err(Error::HashPrevioInvalido);
        }
        aporte.ultimo_hash = evidencia_hash.clone();
        guardar(&env, &recibo_hash, &aporte);
        env.events().publish(
            (symbol_short!("hito"), recibo_hash),
            (hash_previo, evidencia_hash),
        );
        Ok(())
    }

    pub fn ver_aporte(env: Env, recibo_hash: BytesN<32>) -> Result<Aporte, Error> {
        cargar(&env, &recibo_hash)
    }
}

#[cfg(test)]
mod test;
