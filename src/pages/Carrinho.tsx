import { useState, type FormEvent } from 'react';
import { Button, ProductObject, QuantityStepper } from '@ruan-diego/mini-design-system';
import type { PropsRemoto } from '@ruan-diego/mini-event-contracts';
import { formatarPreco } from '../formato';
import { useCarrinho } from '../useCarrinho';
import './carrinho.css';

const MAX_QUANTIDADE = 10;

type Props = Pick<PropsRemoto, 'eventBus' | 'getToken'>;

/**
 * Página do carrinho (rota index). Não trata `carrinho:adicionar-item` nem `carrinho:abrir`: isso é do
 * drawer, que o shell mantém montado; tratar aqui adicionaria cada item duas vezes. As duas instâncias se
 * mantêm iguais pelo `carrinho:atualizado` (ver useCarrinho).
 */
export function Carrinho({ eventBus, getToken }: Props) {
  const [estado, acoes] = useCarrinho(eventBus, getToken);
  const [codigo, setCodigo] = useState('');
  const [motivoDoCupom, setMotivoDoCupom] = useState<string | null>(null);
  const carrinho = estado.carrinho;
  const irParaLoja = () => eventBus.emit('navegar', { rota: '/produtos' });

  async function aplicarCupom(e: FormEvent) {
    e.preventDefault();
    if (!codigo.trim()) {
      setMotivoDoCupom('Digite o código do cupom.');
      return;
    }
    const motivo = await acoes.aplicarCupom(codigo.trim());
    setMotivoDoCupom(motivo);
    if (!motivo) setCodigo('');
  }

  return (
    <section className="wrap car" aria-busy={estado.ocupado || estado.situacao === 'carregando'}>
      <header className="car-topo">
        <h1 className="h2">Carrinho</h1>
        {carrinho && carrinho.itens.length > 0 && (
          <Button variante="ghost" onClick={irParaLoja}>
            <span aria-hidden="true">←</span> Continuar comprando
          </Button>
        )}
      </header>

      {estado.erroDeAcao && (
        <div className="car-erro" role="alert">
          <p>{estado.erroDeAcao}</p>
          <Button variante="ghost" pequeno onClick={acoes.dispensarErro}>Dispensar</Button>
        </div>
      )}

      {estado.situacao === 'carregando' && <div className="car-skeleton" aria-label="Carregando carrinho" />}

      {estado.situacao === 'erro' && (
        <div className="car-vazio" role="alert">
          <p>Não consegui carregar o seu carrinho.</p>
          <Button variante="secundario" onClick={acoes.recarregar}>Tentar de novo</Button>
        </div>
      )}

      {estado.situacao === 'pronto' && carrinho && carrinho.itens.length === 0 && (
        <div className="car-vazio card dots car-sem-itens">
          <ProductObject material="ink" forma="anel" style={{ width: 96 }} />
          <p className="h3">Seu carrinho está vazio.</p>
          <p>Os objetos que você adicionar aparecem aqui.</p>
          <Button variante="primario" onClick={irParaLoja}>Continuar comprando</Button>
        </div>
      )}

      {estado.situacao === 'pronto' && carrinho && carrinho.itens.length > 0 && (
        <div className="car-grade">
          <table className="tbl card car-tabela">
            <caption className="sr">Itens do carrinho</caption>
            <thead>
              <tr>
                <th scope="col">Produto</th>
                <th scope="col">Preço</th>
                <th scope="col">Quantidade</th>
                <th scope="col">Subtotal</th>
                <th scope="col"><span className="sr">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              {carrinho.itens.map((item) => (
                <tr key={item.produtoId}>
                  <th scope="row" className="car-produto">
                    <span className="h4">{item.nome}</span>
                    {item.precoAlterado && item.precoAnterior !== null && (
                      <span className="car-aviso">
                        O preço mudou: era {formatarPreco(item.precoAnterior)}, agora {formatarPreco(item.precoUnitario)}.
                      </span>
                    )}
                  </th>
                  <td className="price car-unitario">{formatarPreco(item.precoUnitario)}</td>
                  <td className="car-quantidade">
                    <QuantityStepper
                      valor={item.quantidade}
                      aoMudar={(nova) => void acoes.alterar(item.produtoId, nova)}
                      min={1}
                      max={MAX_QUANTIDADE}
                      rotulo={`Quantidade de ${item.nome}`}
                    />
                  </td>
                  <td className="price car-subtotal">{formatarPreco(item.subtotal)}</td>
                  <td className="car-remover">
                    <button type="button" className="iconbtn" aria-label={`Remover ${item.nome} do carrinho`} onClick={() => void acoes.remover(item.produtoId)}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                        <path d="M6 6l12 12M18 6 6 18" />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <aside className="car-resumo" aria-label="Resumo do pedido">
            <h2 className="h3">Resumo</h2>

            {carrinho.cupom ? (
              <div className="car-cupom">
                <p>
                  Cupom <strong>{carrinho.cupom.codigo}</strong> aplicado
                </p>
                <Button variante="ghost" pequeno onClick={() => void acoes.removerCupom()}>Remover cupom</Button>
              </div>
            ) : (
              <form className="car-cupom-form" onSubmit={aplicarCupom} noValidate>
                <label htmlFor="cupom">Cupom de desconto</label>
                <div className="car-cupom-linha">
                  <input
                    id="cupom"
                    value={codigo}
                    onChange={(e) => setCodigo(e.target.value)}
                    autoComplete="off"
                    aria-invalid={motivoDoCupom ? true : undefined}
                    aria-describedby={motivoDoCupom ? 'cupom-motivo' : undefined}
                  />
                  <Button type="submit" variante="secundario">Aplicar</Button>
                </div>
                {motivoDoCupom && <p id="cupom-motivo" className="car-cupom-motivo" role="alert">{motivoDoCupom}</p>}
              </form>
            )}

            <dl className="car-totais">
              <div>
                <dt>Subtotal</dt>
                <dd>{formatarPreco(carrinho.subtotal)}</dd>
              </div>
              {carrinho.desconto > 0 && (
                <div className="car-desconto">
                  <dt>Desconto</dt>
                  <dd>−{formatarPreco(carrinho.desconto)}</dd>
                </div>
              )}
              <div>
                <dt>Frete</dt>
                <dd className="car-frete">calculado no checkout</dd>
              </div>
              <div className="car-total">
                <dt>Total</dt>
                <dd>{formatarPreco(carrinho.total)}</dd>
              </div>
            </dl>
            <Button variante="primario" bloco onClick={() => eventBus.emit('navegar', { rota: '/checkout/endereco' })}>
              Finalizar compra
            </Button>
            <p className="muted car-nota">Você entra na sua conta antes do pagamento.</p>
          </aside>
        </div>
      )}
    </section>
  );
}
