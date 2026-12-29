// The site in use since 2019. It stays as it is until the new home page is approved.
import { useState } from 'react'
import { createRoot } from 'react-dom/client'

const menu = [
  ['教学', ['开课计划', '选课名单', '考场分配', '缓考申请']],
  ['场馆', ['预约日历', '使用记录', '场地预订']],
  ['后勤', ['报修工单', '维修班组', '床位调整']],
  ['图书', ['借阅记录', '馆藏检索']],
]

function App() {
  const [page, setPage] = useState('开课计划')
  return (
    <div className="wrap">
      <div className="topbar">
        <b>校园服务</b>
        <span className="user">欢迎您，教务员</span>
      </div>
      <div className="menu">
        {menu.map(([title, pages]) => (
          <div className="menu-box" key={title}>
            <div className="menu-title">{title}</div>
            {pages.map((name) => (
              <div className={name === page ? 'item on' : 'item'} key={name} onClick={() => setPage(name)}>
                {name}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="content">
        <div className="bar">{page}</div>
        <table>
          <tbody>
            <tr>
              <th>编号</th>
              <th>名称</th>
              <th>状态</th>
            </tr>
            <tr>
              <td>001</td>
              <td>{page}示例</td>
              <td className="ok">已完成</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}

createRoot(document.getElementById('app')).render(<App />)
