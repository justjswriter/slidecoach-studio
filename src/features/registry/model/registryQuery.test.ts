import { defaultQuery, parseRegistryQuery, queryKeyOf, toSearchParams } from './registryQuery'

const parse = (search: string) => parseRegistryQuery(new URLSearchParams(search))

describe('фильтры реестра в адресе', () => {
  it('читает адрес и собирает его обратно', () => {
    const search = 'q=%D1%80%D0%B5%D1%87%D1%8C&status=approved&sort=title&dir=desc&page=3'
    const query = parse(search)

    expect(query).toEqual({ q: 'речь', status: 'approved', department: '', sort: 'title', dir: 'desc', page: 3 })
    expect(toSearchParams(query).toString()).toBe(search)
  })

  it('заменяет неизвестные значения на значения по умолчанию', () => {
    expect(parse('status=hacked&sort=password&dir=up&page=-5')).toEqual(defaultQuery)
    expect(parse('page=2.5')).toEqual(defaultQuery)
  })

  it('не пишет в адрес значения по умолчанию', () => {
    expect(toSearchParams(defaultQuery).toString()).toBe('')
  })

  it('считает одинаковыми запросы с другим порядком параметров и лишними пробелами', () => {
    expect(queryKeyOf(parse('page=2&q=речь '))).toBe(queryKeyOf(parse('q=речь&page=2')))
  })
})
